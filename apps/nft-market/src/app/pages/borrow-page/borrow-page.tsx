import { useWeb3Context, useImpersonateAccount } from "@fantohm/shared-web3";
import { Box, Button, CircularProgress, Container, Grid } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
  useGetListingsQuery,
  useGetLoansQuery,
  useGetNftAssetsQuery,
  useGetRentalsQuery,
  useLazyGetNftAssetsQuery,
  useLazyGetRentalRequestsQuery,
} from "../../api/backend-api";
import BorrowerAssetFilter from "../../components/asset-filter/borrower-asset-filter/borrower-asset-filter";
import AssetList from "../../components/asset-list/asset-list";
import HeaderBlurryImage from "../../components/header-blurry-image/header-blurry-image";
import { RootState } from "../../store";
import { selectAssetsByQuery } from "../../store/selectors/asset-selectors";
import {
  Asset,
  AssetStatus,
  BackendLoanQueryParams,
  BackendNftAssetsQueryParams,
  FrontendAssetFilterQuery,
  LoanStatus,
  RentalRequestType,
  RentalStatus,
} from "../../types/backend-types";
import style from "./borrow-page.module.scss";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";
import { ListingQueryParam } from "../../store/reducers/interfaces";
import { GridView, ViewList } from "@mui/icons-material";
import AssetListVariant from "../../components/asset-list/asset-list-variant";
import styled from "@emotion/styled";

const ViewSwitchBar = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1rem 0;

  button {
    padding: 0.5rem 1rem;
  }
`;

export const BorrowPage = (): JSX.Element => {
  const take = 24;
  const { address } = useWeb3Context();
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const { authSignature } = useSelector((state: RootState) => state.backend);
  const isOpenseaUp = useSelector((state: RootState) => state.app.isOpenseaUp);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [showListVariant, setShowListVariantState] = useState(
    localStorage.getItem("show-list-variant") === "on"
  );
  const setShowListVariant = (value: boolean) => {
    localStorage.setItem("show-list-variant", value ? "on" : "off");
    setShowListVariantState(value);
  };

  // query to pass to opensea to pull data
  const actualAddress = isImpersonating ? impersonateAddress : address;
  const [nftPortQuery, setNftPortQuery] = useState<BackendNftAssetsQueryParams>({
    limit: take,
    walletAddress: actualAddress,
  });
  const [trigger] = useLazyGetRentalRequestsQuery();
  const { rentalRequests } = useSelector((state: RootState) => state.rentalRequests);

  const url = new URL(window.location.href);
  const collectionAddress = url.searchParams.get("collection") || undefined;

  const [continuation, setContinuation] = useState("");
  const [hasNext, setHasNext] = useState(true);

  // query to use on frontend to filter cached results and ultimately display
  const [assetQuery, setAssetQuery] = useState<FrontendAssetFilterQuery>({
    status: "All",
    wallet: actualAddress,
    assetContractAddress: collectionAddress,
  });

  // query to use on backend api call, to pull data we have
  const [getListingQuery, setGetListingQuery] = useState<ListingQueryParam>({
    skip: 0,
    take: 48,
  });

  // query assets in escrow
  const [loansQuery, setLoansQuery] = useState<BackendLoanQueryParams>({
    skip: 0,
    take: 50,
    walletAddress: actualAddress,
    status: LoanStatus.Active,
  });

  // load assets from nftport api
  const [getNftAssets, { data: npResponse }] = useLazyGetNftAssetsQuery();

  const { data: loans, isLoading: isLoansLoading } = useGetLoansQuery(loansQuery, {
    skip:
      !actualAddress ||
      (assetQuery.status !== AssetStatus.Locked && assetQuery.status !== "All"),
  });

  const { isLoading: isActiveRentalsAsLenderLoading, data: activeRentalsAsLender } =
    useGetRentalsQuery(
      {
        sortQuery: "rental.updatedAt:DESC",
        lender: actualAddress,
        status: RentalStatus.Inrent,
      },
      {
        skip: !actualAddress,
      }
    );
  const { isLoading: isActiveRentalsAsBorrowerLoading, data: activeRentalsAsBorrower } =
    useGetRentalsQuery(
      {
        sortQuery: "rental.updatedAt:DESC",
        borrower: actualAddress,
        status: RentalStatus.Inrent,
      },
      {
        skip: !actualAddress,
      }
    );
  const isRentalsLoading =
    isActiveRentalsAsLenderLoading || isActiveRentalsAsBorrowerLoading;
  const rentals = [...(activeRentalsAsLender || []), ...(activeRentalsAsBorrower || [])];

  // using the opensea assets, crosscheck with backend api for correlated data
  const { isLoading: isAssetLoading } = useGetListingsQuery(getListingQuery, {
    skip: !getListingQuery.contractAddresses || !authSignature,
  });

  const myAssets = useSelector((state: RootState) =>
    selectAssetsByQuery(state, assetQuery)
  );
  const allMyAssets = useSelector((state: RootState) =>
    selectAssetsByQuery(state, { wallet: actualAddress })
  );

  useEffect(() => {
    const newQuery = {
      ...getListingQuery,
      contractAddresses: npResponse?.assets?.map((asset: Asset) =>
        (asset.assetContractAddress || "").toString()
      ),
      tokenIds: npResponse?.assets?.map((asset: Asset) =>
        (asset.tokenId || "").toString()
      ),
    };
    setGetListingQuery(newQuery);
    // store the next page cursor ID
    if (npResponse && npResponse.continuation) {
      setHasNext(true);
      setContinuation(npResponse?.continuation || "");
    } else if (npResponse && npResponse.continuation === null) {
      setHasNext(false);
    }
    if (
      newQuery.contractAddresses &&
      newQuery.tokenIds &&
      newQuery.contractAddresses.length > 0
    ) {
      trigger({
        lender: address,
        type: RentalRequestType.TokenRequestByLender,
        contractAddresses: newQuery.contractAddresses.join(","),
        tokenIds: newQuery.tokenIds.join(","),
      });
    }
  }, [npResponse, npResponse?.assets]);

  useEffect(() => {
    if (actualAddress) {
      setNftPortQuery({
        ...nftPortQuery,
        walletAddress: actualAddress,
      });
      setAssetQuery({
        ...assetQuery,
        wallet: actualAddress,
      });
      setLoansQuery({
        ...loansQuery,
        borrowerAddress: actualAddress,
      });
    }
  }, [address, actualAddress]);

  const assetsInEscrow =
    loans
      ?.map((loan) => loan?.assetListing?.asset)
      .filter((asset) => asset?.status === AssetStatus.Locked) || [];

  const rentalAssets = rentals
    .filter((item) => item.request.asset)
    .map((item) => ({
      ...item.request.asset!,
      owner: {
        ...item.request.asset?.owner,
        address: item.borrower.address,
      },
      status: AssetStatus.InRent,
    }));

  const assetsToShow: Asset[] = useMemo(() => {
    let assets = myAssets;
    if (assetQuery.status === AssetStatus.Locked && loans) {
      assets = assetsInEscrow;
    } else if (assetQuery.status === AssetStatus.InRent && rentals) {
      assets = rentalAssets;
    } else if (assetQuery.status === "All") {
      assets = [
        ...myAssets,
        ...rentalAssets,
        ...assetsInEscrow.filter(
          (asset) => asset.owner.address.toLowerCase() !== actualAddress.toLowerCase()
        ),
      ];
    }

    return assets
      .map((item) => {
        if (
          Object.values(rentalRequests)
            .filter(
              (item) =>
                item.lender &&
                item.lender.address?.toLowerCase() == actualAddress?.toLowerCase()
            )
            .findIndex(
              (r) =>
                r.collection?.toLowerCase() == item.assetContractAddress?.toLowerCase() &&
                r.tokenId == item.tokenId
            ) !== -1
        ) {
          return {
            ...item,
            status: AssetStatus.Rentable,
          };
        }
        return item;
      })
      .filter((item) => {
        if (assetQuery.status === AssetStatus.Rentable) {
          return item.status === AssetStatus.Rentable;
        }
        return true;
      })
      .sort((assetA: Asset, assetB: Asset) =>
        // always sort escrow to top to avoid infinite scroll injecting in the middle
        assetA.status === AssetStatus.Locked && assetB.status !== AssetStatus.Locked
          ? -1
          : 1
      );
  }, [rentalRequests, rentals, assetsInEscrow, assetQuery.status, myAssets]);

  const isWalletConnected = address && authSignature;

  const fetchMoreData = () => {
    setAssetsLoading(true);
    getNftAssets({ ...nftPortQuery, continuation: continuation }).then(() =>
      setAssetsLoading(false)
    );
  };

  const blurAsset = myAssets.find(
    (asset) => asset?.imageUrl || asset?.gifUrl || asset?.threeDUrl
  );

  // as soon as all data is ready, fetch assets
  useEffect(() => {
    if (!nftPortQuery.walletAddress || !isOpenseaUp) return;
    fetchMoreData();
  }, [nftPortQuery.walletAddress, isOpenseaUp]);

  // if the query changes, refetch assets
  useEffect(() => {
    if (assetsLoading || !nftPortQuery.walletAddress) return;
    fetchMoreData();
  }, [nftPortQuery]);

  return (
    <Container className={style["borrowPageContainer"]} maxWidth={`xl`}>
      <HeaderBlurryImage
        url={
          myAssets.length > 0
            ? blurAsset?.imageUrl ||
              blurAsset?.gifUrl ||
              blurAsset?.threeDUrl ||
              (themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight)
            : ""
        }
        height="300px"
      />
      <Box className="flex fr fj-sb ai-c">
        <h1>Choose an asset to collateralize</h1>
      </Box>
      <Box sx={{ mt: "3em" }}>
        <Grid container columnSpacing={5}>
          <Grid item xs={12} md={3}>
            <BorrowerAssetFilter query={assetQuery} setQuery={setAssetQuery} />
          </Grid>
          <Grid item xs={12} md={9}>
            <ViewSwitchBar>
              <Button
                sx={{ opacity: showListVariant ? 0.5 : 1 }}
                startIcon={<GridView />}
                onClick={() => setShowListVariant(false)}
              >
                Grid
              </Button>
              <Button
                sx={{ opacity: !showListVariant ? 0.5 : 1 }}
                startIcon={<ViewList />}
                onClick={() => setShowListVariant(true)}
              >
                List
              </Button>
            </ViewSwitchBar>

            {!isWalletConnected && (
              <Box className="flex fr fj-c">
                <h1>Please connect your wallet.</h1>
              </Box>
            )}
            {isWalletConnected &&
              (assetsLoading || isLoansLoading || isRentalsLoading || isAssetLoading) && (
                <Box className="flex fr fj-c">
                  <CircularProgress />
                </Box>
              )}
            {isWalletConnected &&
              !(assetsLoading || isLoansLoading || isRentalsLoading || isAssetLoading) &&
              (!assetsToShow || assetsToShow.length === 0) && (
                <Box
                  className="flex fr fj-c"
                  sx={{
                    mt: "5rem",
                    fontWeight: "400",
                    fontSize: "1.5rem",
                  }}
                >
                  No assets have been found in your wallet
                </Box>
              )}
            {assetsToShow && assetsToShow.length > 0 && showListVariant && (
              <AssetListVariant
                allAssetsCount={allMyAssets.length}
                assets={assetsToShow}
                type="borrow"
                fetchData={fetchMoreData}
                hasMore={hasNext}
              />
            )}
            {assetsToShow && assetsToShow.length > 0 && !showListVariant && (
              <AssetList
                allAssetsCount={
                  allMyAssets.length + assetsInEscrow.length + rentalAssets.length
                }
                assets={assetsToShow}
                type="borrow"
                fetchData={fetchMoreData}
                hasMore={hasNext}
              />
            )}
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default BorrowPage;
