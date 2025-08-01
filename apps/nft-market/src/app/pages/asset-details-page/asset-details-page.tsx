import { useImpersonateAccount, useWeb3Context } from "@fantohm/shared-web3";
import { Box, CircularProgress, Container, Grid, Paper, Typography } from "@mui/material";
import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {
  useGetCOffersQuery,
  useGetCollectionsQuery,
  useGetListingsQuery,
  useGetLoansQuery,
  useGetNftAssetQuery,
  useGetOffersQuery,
  useGetRentalRequestsQuery,
  useGetRentalsQuery,
  useValidateNFTQuery,
} from "../../api/backend-api";
import AssetDetails from "../../components/asset-details/asset-details";
import BorrowerCreateListing from "../../components/borrower-create-listing/borrower-create-listing";
import BorrowerListingDetails from "../../components/borrower-listing-details/borrower-listing-details";
import BorrowerLoanDetails from "../../components/borrower-loan-details/borrower-loan-details";
import LenderListingTerms from "../../components/lender-listing-terms/lender-listing-terms";
import LenderLoanDetails from "../../components/lender-loan-details/lender-loan-details";
import OffersList, { OffersListFields } from "../../components/offers-list/offers-list";
import RentalOffersList, {
  RentalOffersListFields,
} from "../../components/offers-list/rental-offer-list";
import COffersList, {
  COffersListFields,
} from "../../components/coffers-list/coffers-list";
import OwnerInfo from "../../components/owner-info/owner-info";
import PreviousLoans from "../../components/previous-loans/previous-loans";
import { RootState } from "../../store";
import { selectAssetByAddress } from "../../store/selectors/asset-selectors";
import { selectListingsByAddress } from "../../store/selectors/listing-selectors";
import {
  AssetStatus,
  Listing,
  ListingStatus,
  Loan,
  LoanStatus,
  RentalRequestType,
  RentalStatus,
} from "../../types/backend-types";
import { useRentalDebug } from "../../hooks/use-rental-debug";

export const AssetDetailsPage = (): JSX.Element => {
  const params = useParams();
  const { address } = useWeb3Context();
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const userAddress = isImpersonating ? impersonateAddress : address;
  const isRentalDebug = useRentalDebug();

  const { authSignature } = useSelector((state: RootState) => state.backend);

  const [page, setPage] = useState(0);

  const { data: collections } = useGetCollectionsQuery({
    contractAddress: params["contractAddress"] || "123",
  });

  // find listing from store
  const listings = useSelector((state: RootState) =>
    selectListingsByAddress(state, {
      contractAddress: params["contractAddress"] || "123",
      tokenId: params["tokenId"] || "123",
    })
  );

  // find asset from store
  const asset = useSelector((state: RootState) =>
    selectAssetByAddress(state, {
      contractAddress: params["contractAddress"] || "123",
      tokenId: params["tokenId"] || "123",
    })
  );

  const isVerified = useMemo(
    () =>
      asset?.collection?.verified ||
      (collections || []).find(
        (x) =>
          x.contractAddress.toLowerCase() ===
          (asset && asset.assetContractAddress.toLowerCase())
      )?.verified,
    [collections, asset]
  );

  // load asset data from backend
  const { data: npResponse, isLoading: isAssetLoading } = useGetNftAssetQuery(
    {
      contractAddress: params["contractAddress"] || "",
      tokenId: params["tokenId"] || "",
    },
    { skip: !params["contractAddress"] || !params["tokenId"] }
  );

  // load listing data from backend
  const { isLoading: isListingLoading } = useGetListingsQuery(
    {
      skip: 0,
      take: 50,
      contractAddresses: [params["contractAddress"] || ""],
      tokenIds: [params["tokenId"] || ""],
    },
    { skip: !params["contractAddress"] || !params["tokenId"] }
  );
  const { isLoading: isRentalRequestLoading, data: rentalRequests } =
    useGetRentalRequestsQuery(
      {
        type: RentalRequestType.TokenRequestByLender,
        contractAddresses: params["contractAddress"] || "",
        tokenIds: params["tokenId"] || "",
      },
      { skip: !isRentalDebug }
    );
  const { isLoading: isRentalOfferLoading, data: rentalOffers } =
    useGetRentalRequestsQuery(
      {
        type: RentalRequestType.TokenRequestByBorrower,
        lender: asset?.owner?.address,
        contractAddresses: params["contractAddress"] || "",
        tokenIds: params["tokenId"] || "",
        sortQuery: "rental_request.createdAt:DESC",
      },
      { skip: !asset?.owner || !isRentalDebug }
    );

  const { error: isValidNFTError, isLoading: isValidating } = useValidateNFTQuery(
    asset?.id?.toString() || "",
    { skip: !authSignature || !asset?.id }
  );

  // load loans for this contract
  const { data: loans, isLoading: isLoansLoading } = useGetLoansQuery(
    {
      skip: 0,
      take: 1,
      sortQuery: "loan.updatedAt:DESC",
      assetId: asset?.id || "",
      status: LoanStatus.Active,
    },
    {
      skip: !authSignature || !asset || !asset.id || asset.status !== AssetStatus.Locked,
    }
  );
  const { data: rentals, isLoading: isRentalsLoading } = useGetRentalsQuery(
    {
      skip: 0,
      take: 1,
      sortQuery: "rental.updatedAt:DESC",
      contractAddresses: asset?.assetContractAddress || "123",
      tokenIds: asset?.tokenId || "123",
      status: RentalStatus.Inrent,
    },
    {
      skip: !authSignature || !asset || !isRentalDebug,
    }
  );
  const { data: coffers } = useGetCOffersQuery({
    contractAddresses: (asset && asset.assetContractAddress) || "",
    isActive: true,
  });

  // is the user the owner of the asset?
  const isValidNFT = useMemo(() => {
    return (
      (isValidNFTError as any)?.data?.message !==
      "This asset is already transferred outside our platform."
    );
  }, [isValidNFTError]);

  const activeListing: Listing | undefined = useMemo(() => {
    return listings.find(
      (listing: Listing) =>
        listing.status === ListingStatus.Listed ||
        listing.status === ListingStatus.Pending
    );
  }, [listings]);

  const assetId = useMemo(() => {
    if (!asset) {
      return null;
    }
    return asset?.id;
  }, [asset]);

  const { data: offers, isLoading: isOffersLoading } = useGetOffersQuery({
    assetId: assetId || "xxx",
    assetListingId: activeListing?.id || "",
    sortQuery: "offer.updatedAt:DESC",
  });

  const activeLoan = useMemo(() => {
    return (loans || []).find((loan: Loan) => loan.status === LoanStatus.Active);
  }, [loans, isLoansLoading]);

  const activeRental = useMemo(() => {
    if (!rentals) return undefined;
    return rentals.find(
      (rental) => rental.status === RentalStatus.Inrent && !rental.deletedAt
    );
  }, [rentals]);

  const activeRentalRequest = useMemo(() => {
    if (!activeListing && !activeRental && rentalRequests && asset) {
      return rentalRequests.filter(
        (request) =>
          request.lender.address?.toLowerCase() === asset.owner.address?.toLowerCase()
      )[0];
    }
    return undefined;
  }, [rentalRequests, activeRental, asset, activeListing]);

  const activeRentalOffers = useMemo(() => {
    if (!activeRental) {
      return rentalOffers;
    }
    return undefined;
  }, [activeRental, rentalOffers]);

  const activeCOffers = useMemo(() => {
    if (activeLoan?.coffer) return [];

    return (coffers || []).filter(
      (x) =>
        x.collection.toLowerCase() === asset?.assetContractAddress.toLowerCase() &&
        x.lender.address.toLowerCase() !== asset.owner.address.toLowerCase() &&
        x.lender.address.toLowerCase() !== userAddress.toLowerCase()
    );
  }, [coffers, asset]);

  const isOwner = useMemo(() => {
    if (activeLoan) {
      return (
        userAddress.toLowerCase() === activeLoan.assetListing?.asset?.wallet.toLowerCase()
      );
    }
    return userAddress.toLowerCase() === asset?.owner?.address.toLowerCase();
  }, [asset, userAddress]);

  const assetStatus = useMemo(() => {
    if (asset?.status == AssetStatus.Listed && !activeListing) {
      return AssetStatus.New;
    }
    return asset?.status;
  }, [asset?.status, activeListing]);

  const offersFields = [
    OffersListFields.LENDER_PROFILE,
    OffersListFields.PRINCIPAL,
    OffersListFields.TOTAL_INTEREST,
    OffersListFields.REPAYMENT_TOTAL,
    OffersListFields.APR,
    OffersListFields.DURATION,
    OffersListFields.EXPIRATION,
  ];
  const rentalOffersFields = [
    RentalOffersListFields.OFFERED_BY,
    RentalOffersListFields.OFFER_VALUE,
    RentalOffersListFields.DURATION,
    RentalOffersListFields.EXPIRATION,
    RentalOffersListFields.OFFER_MADE,
  ];
  const coffersFields = [
    COffersListFields.OFFERED_BY,
    COffersListFields.OFFER_VALUE,
    COffersListFields.REPAYMENT,
    COffersListFields.APR,
    COffersListFields.DURATION,
    COffersListFields.EXPIRE,
    COffersListFields.TIME,
  ];
  if (
    isListingLoading ||
    isRentalRequestLoading ||
    isRentalOfferLoading ||
    isRentalsLoading ||
    isAssetLoading ||
    !asset ||
    isLoansLoading ||
    isValidating
  ) {
    return !isAssetLoading && !npResponse ? (
      <main style={{ padding: "1rem" }}>
        <h1>404</h1>
        <p>There's nothing here!</p>
      </main>
    ) : (
      <Box className="flex fr fj-c">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <AssetDetails
        contractAddress={asset.assetContractAddress}
        tokenId={asset.tokenId}
        listing={activeListing}
        rentalRequest={activeRentalRequest}
        rentalOffers={activeRentalOffers}
        rental={activeRental}
        sx={{ mt: "5em", mb: "3em" }}
      />
      {!activeListing && !asset && <h1>Loading...</h1>}
      {!authSignature &&
        activeListing &&
        activeListing.asset?.status === AssetStatus.Listed && (
          <Box className="flex fr fj-c">
            <h2>Connect your wallet to fund the loan or make an offer.</h2>
          </Box>
        )}
      {isValidNFT === false && (
        <Container sx={{ mt: "3em" }}>
          <Paper>
            <Box className="flex fr fj-sa fw">
              <Box className="flex fc">
                <Typography>NFT has been transferred</Typography>
              </Box>
            </Box>
          </Paper>
        </Container>
      )}
      {isValidNFT !== false &&
        asset &&
        isVerified &&
        authSignature &&
        !isOwner &&
        activeListing &&
        activeListing.asset &&
        activeListing.asset?.status === AssetStatus.Listed && (
          <LenderListingTerms
            offers={offers || []}
            listing={activeListing}
            sx={{ mt: "3em" }}
            key={`llt-${activeListing.id}`}
          />
        )}
      {isValidNFT !== false &&
        asset &&
        !isOwner &&
        activeLoan &&
        activeLoan.assetListing &&
        activeLoan.assetListing.asset?.status === AssetStatus.Locked &&
        authSignature && (
          <LenderLoanDetails asset={asset} loan={activeLoan} sx={{ mt: "3em" }} />
        )}
      {isValidNFT !== false &&
        isOwner &&
        !activeRental &&
        authSignature &&
        [AssetStatus.Ready, AssetStatus.New].includes(assetStatus) && (
          <BorrowerCreateListing asset={asset} sx={{ mt: "3em" }} />
        )}
      {isValidNFT !== false &&
        isOwner &&
        authSignature &&
        assetStatus === AssetStatus.Listed && (
          <BorrowerListingDetails asset={asset} sx={{ mt: "3em" }} />
        )}
      {isValidNFT !== false &&
        isOwner &&
        authSignature &&
        assetStatus === AssetStatus.Locked &&
        activeLoan && (
          <BorrowerLoanDetails asset={asset} loan={activeLoan} sx={{ mt: "3em" }} />
        )}
      {authSignature && offers && offers.length > 0 && activeListing && !activeLoan && (
        <OffersList
          offers={offers.slice(page, page + 5)}
          isLoading={isOffersLoading || isRentalOfferLoading}
          fields={offersFields}
          title="Offers received"
          page={page}
          count={Math.ceil(offers.length / 5)}
          goToPage={(p) => setPage(p)}
        />
      )}
      {authSignature &&
        activeRentalOffers &&
        activeRentalOffers.length > 0 &&
        activeRentalRequest && (
          <RentalOffersList
            offers={activeRentalOffers}
            isLoading={isOffersLoading || isRentalOfferLoading}
            fields={rentalOffersFields}
            title="Rental Offers received"
          />
        )}
      {authSignature && activeCOffers && !activeLoan && (
        <COffersList asset={asset} coffers={activeCOffers} fields={coffersFields} />
      )}
      <Container maxWidth="xl" sx={{ mt: "5em" }}>
        <Grid container columnSpacing={5}>
          <Grid item xs={12} md={5}>
            <OwnerInfo address={asset.owner.address} />
          </Grid>
          <Grid item xs={12} md={7}>
            <PreviousLoans asset={asset} />
          </Grid>
        </Grid>
      </Container>
    </>
  );
};

export default AssetDetailsPage;
