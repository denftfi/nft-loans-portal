/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { Box, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useImpersonateAccount } from "@fantohm/shared-web3";
import {
  queryAssetsFromBackend,
  useGetCOffersQuery,
  useGetRentalRequestsQuery,
  useLazyGetMyOffersQuery,
} from "../../../api/backend-api";
import { RootState } from "../../../store";
import { Offer, RentalRequest, RentalRequestType } from "../../../types/backend-types";
import OffersList, {
  OffersListFields,
} from "../../../components/offers-list/offers-list";
import COffersList, {
  COffersListFields,
} from "../../../components/coffers-list/coffers-list";
import RentalOffersList, {
  RentalOffersListFields,
} from "../../../components/offers-list/rental-offer-list";
import style from "./my-account-offers.module.scss";

type OffersTableStatus = {
  loading: boolean;
  data: Offer[];
  count: number;
  page: number;
};

const initialOffersTableStatus: OffersTableStatus = {
  loading: true,
  data: [],
  count: 0,
  page: 0,
};

export function MyAccountOffers() {
  const { user } = useSelector((state: RootState) => state.backend);
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const userAddress = isImpersonating ? impersonateAddress : user.address;

  const [triggerActiveBorrowerOffers, activeBorrowerOffersData] =
    useLazyGetMyOffersQuery();
  const [triggerActiveLenderOffers, activeLenderOffersData] = useLazyGetMyOffersQuery();
  const [triggerPastBorrowerOffers, pastBorrowerOffersData] = useLazyGetMyOffersQuery();
  const [triggerPastLenderOffers, pastLenderOffersData] = useLazyGetMyOffersQuery();

  const { data: coffers } = useGetCOffersQuery({ lender: userAddress, isActive: true });

  const { isLoading: isRentalOffersAsLenderLoading, data: rentalOffersAsLender } =
    useGetRentalRequestsQuery({
      type: RentalRequestType.TokenRequestByBorrower,
      lender: userAddress.toLowerCase(),
      sortQuery: "rental_request.createdAt:DESC",
    });
  const { isLoading: isRentalOffersAsBorrowerLoading, data: rentalOffersAsBorrower } =
    useGetRentalRequestsQuery({
      type: RentalRequestType.TokenRequestByBorrower,
      borrower: userAddress.toLowerCase(),
      sortQuery: "rental_request.createdAt:DESC",
    });

  const [activeRentalOffersAsLender, setActiveRentalOffersAsLender] = useState<
    RentalRequest[]
  >([]);
  const [activeRentalOffersAsBorrower, setActiveRentalOffersAsBorrower] = useState<
    RentalRequest[]
  >([]);

  const [activeBorrowerOffersStatus, setActiveBorrowerOffersStatus] =
    useState<OffersTableStatus>(initialOffersTableStatus);
  const [activeLenderOffersStatus, setActiveLenderOffersStatus] =
    useState<OffersTableStatus>(initialOffersTableStatus);
  const [pastBorrowerOffersStatus, setPastBorrowerOffersStatus] =
    useState<OffersTableStatus>(initialOffersTableStatus);
  const [pastLenderOffersStatus, setPastLenderOffersStatus] = useState<OffersTableStatus>(
    initialOffersTableStatus
  );

  useEffect(() => {
    if (userAddress.length === 0) return;
    triggerActiveBorrowerOffers({
      address: userAddress,
      isActive: true,
      skip: 0,
      take: 5,
    });
    triggerActiveLenderOffers({
      address: userAddress,
      asLender: true,
      isActive: true,
      skip: 0,
      take: 5,
    });
    triggerPastBorrowerOffers({ address: userAddress, skip: 0, take: 5 });
    triggerPastLenderOffers({ address: userAddress, asLender: true, skip: 0, take: 5 });
  }, [userAddress]);

  useEffect(() => {
    setActiveBorrowerOffersStatus({
      page: activeBorrowerOffersStatus.page,
      loading: false,
      count: activeBorrowerOffersData.data?.count || 0,
      data: activeBorrowerOffersData.data?.data || [],
    });
  }, [activeBorrowerOffersData.data]);
  useEffect(() => {
    setActiveLenderOffersStatus({
      page: activeLenderOffersStatus.page,
      loading: false,
      count: activeLenderOffersData.data?.count || 0,
      data: activeLenderOffersData.data?.data || [],
    });
  }, [activeLenderOffersData.data]);
  useEffect(() => {
    setPastBorrowerOffersStatus({
      page: pastBorrowerOffersStatus.page,
      loading: false,
      count: pastBorrowerOffersData.data?.count || 0,
      data: pastBorrowerOffersData.data?.data || [],
    });
  }, [pastBorrowerOffersData.data]);
  useEffect(() => {
    setPastLenderOffersStatus({
      page: pastLenderOffersStatus.page,
      loading: false,
      count: pastLenderOffersData.data?.count || 0,
      data: pastLenderOffersData.data?.data || [],
    });
  }, [pastLenderOffersData.data]);

  useEffect(() => {
    if (!rentalOffersAsLender) return;

    queryAssetsFromBackend(
      rentalOffersAsLender.map((item) => ({
        contractAddress: item.collection,
        tokenId: item.tokenId,
      }))
    ).then((assets) => {
      const requests = [];
      if (assets) {
        for (let i = 0; i < rentalOffersAsLender.length; i++) {
          const asset = assets.find(
            (asset) =>
              asset.assetContractAddress?.toLowerCase() ===
                rentalOffersAsLender[i].collection?.toLowerCase() &&
              asset.tokenId?.toLowerCase() ===
                rentalOffersAsLender[i].tokenId?.toLowerCase()
          );
          requests.push({
            ...rentalOffersAsLender[i],
            asset: asset,
          });
        }
      }

      setActiveRentalOffersAsLender(requests);
    });
  }, [rentalOffersAsLender]);

  useEffect(() => {
    if (!rentalOffersAsBorrower) return;

    queryAssetsFromBackend(
      rentalOffersAsBorrower.map((item) => ({
        contractAddress: item.collection,
        tokenId: item.tokenId,
      }))
    ).then((assets) => {
      const requests = [];
      if (assets) {
        for (let i = 0; i < rentalOffersAsBorrower.length; i++) {
          const asset = assets.find(
            (asset) =>
              asset.assetContractAddress?.toLowerCase() ===
                rentalOffersAsBorrower[i].collection?.toLowerCase() &&
              asset.tokenId?.toLowerCase() ===
                rentalOffersAsBorrower[i].tokenId?.toLowerCase()
          );
          requests.push({
            ...rentalOffersAsBorrower[i],
            asset: asset,
          });
        }
      }

      setActiveRentalOffersAsBorrower(requests);
    });
  }, [rentalOffersAsBorrower]);

  const offerListFields = [
    OffersListFields.ASSET,
    OffersListFields.NAME,
    OffersListFields.REPAYMENT_TOTAL,
    OffersListFields.TOTAL_INTEREST,
    OffersListFields.APR,
    OffersListFields.DURATION,
    OffersListFields.EXPIRATION,
    OffersListFields.BORROWER_ADDRESS,
    OffersListFields.LENDER_ADDRESS,
  ];
  const rentalOffersFields = [
    RentalOffersListFields.ASSET,
    RentalOffersListFields.NAME,
    RentalOffersListFields.OFFER_VALUE,
    RentalOffersListFields.DURATION,
    RentalOffersListFields.EXPIRATION,
    RentalOffersListFields.BORROWER_ADDRESS,
    RentalOffersListFields.LENDER_ADDRESS,
  ];
  const coffersFields = [
    COffersListFields.ASSET,
    COffersListFields.NAME,
    COffersListFields.OFFER_VALUE,
    COffersListFields.REPAYMENT,
    COffersListFields.APR,
    COffersListFields.DURATION,
    COffersListFields.LENDER_ADDRESS,
    COffersListFields.BORROWER_ADDRESS,
  ];

  const handleGoTo = (page: number, index: number) => {
    if (index === 0)
      triggerActiveBorrowerOffers({
        address: userAddress,
        isActive: true,
        skip: page * 5,
        take: 5,
      });
    else if (index === 1)
      triggerActiveLenderOffers({
        address: userAddress,
        asLender: true,
        isActive: true,
        skip: page * 5,
        take: 5,
      });
    else if (index === 2)
      triggerPastBorrowerOffers({
        address: userAddress,
        skip: page * 5,
        take: 5,
      });
    else
      triggerPastLenderOffers({
        address: userAddress,
        asLender: true,
        skip: page * 5,
        take: 5,
      });
    [
      setActiveBorrowerOffersStatus,
      setActiveLenderOffersStatus,
      setPastBorrowerOffersStatus,
      setPastLenderOffersStatus,
    ][index]({
      ...[
        activeBorrowerOffersStatus,
        activeLenderOffersStatus,
        pastBorrowerOffersStatus,
        pastLenderOffersStatus,
      ][index],
      page,
      loading: true,
    });
  };

  return (
    <Box className={`flex fc fj-c ai-c ${style["responsive_table"]}`}>
      <Box className={style["detailInfoBox"]}>
        <OffersList
          offers={activeBorrowerOffersStatus.data}
          fields={offerListFields}
          isLoading={activeBorrowerOffersStatus.loading}
          title="Active offers as a borrower"
          count={activeBorrowerOffersStatus.count}
          page={activeBorrowerOffersStatus.page}
          goToPage={(p) => handleGoTo(p, 0)}
        />
      </Box>
      <Box className={style["detailInfoBox"]}>
        <OffersList
          offers={activeLenderOffersStatus.data}
          fields={offerListFields}
          isLoading={activeLenderOffersStatus.loading}
          title="Active offers as a lender"
          count={activeLenderOffersStatus.count}
          page={activeLenderOffersStatus.page}
          goToPage={(p) => handleGoTo(p, 1)}
        />
      </Box>
      <Box className={style["detailInfoBox"]}>
        <RentalOffersList
          offers={activeRentalOffersAsLender}
          isLoading={false}
          fields={rentalOffersFields}
          title="Active Rental Offers as a lender"
        />
      </Box>
      <Box className={style["detailInfoBox"]}>
        <RentalOffersList
          offers={activeRentalOffersAsBorrower}
          isLoading={false}
          fields={rentalOffersFields}
          title="Active Rental Offers as a borrower"
        />
      </Box>
      <Box className={style["detailInfoBox"]}>
        <OffersList
          offers={pastBorrowerOffersStatus.data}
          fields={offerListFields}
          isLoading={pastBorrowerOffersStatus.loading}
          title="Previous offers as a borrower"
          count={pastBorrowerOffersStatus.count}
          page={pastBorrowerOffersStatus.page}
          goToPage={(p) => handleGoTo(p, 2)}
        />
      </Box>
      <Box className={style["detailInfoBox"]}>
        <OffersList
          offers={pastLenderOffersStatus.data}
          fields={offerListFields}
          isLoading={pastLenderOffersStatus.loading}
          title="Previous offers as a lender"
          count={pastLenderOffersStatus.count}
          page={pastLenderOffersStatus.page}
          goToPage={(p) => handleGoTo(p, 3)}
        />
      </Box>
      <Box className={style["detailInfoBox"]}>
        <COffersList isLender coffers={coffers || []} fields={coffersFields} />
      </Box>
      {(coffers || []).length === 0 &&
        !activeLenderOffersStatus.loading &&
        !activeBorrowerOffersStatus.loading &&
        !pastLenderOffersStatus.loading &&
        !pastBorrowerOffersStatus.loading &&
        !isRentalOffersAsLenderLoading &&
        !isRentalOffersAsBorrowerLoading && (
          <Box>
            <Typography variant="h5" sx={{ mt: "20px", mb: "20px " }}>
              {activeBorrowerOffersStatus.count === 0 &&
                activeLenderOffersStatus.count === 0 &&
                pastBorrowerOffersStatus.count === 0 &&
                pastLenderOffersStatus.count === 0 &&
                activeRentalOffersAsLender.length === 0 &&
                activeRentalOffersAsBorrower.length === 0 &&
                (coffers || []).length === 0 &&
                "You don`t currently have any offers"}
            </Typography>
          </Box>
        )}
    </Box>
  );
}

export default MyAccountOffers;
