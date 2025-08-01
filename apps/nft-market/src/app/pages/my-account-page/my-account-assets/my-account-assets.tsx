import {
  Box,
  Select,
  CircularProgress,
  MenuItem,
  Container,
  SelectChangeEvent,
} from "@mui/material";
import { useCallback, useEffect, useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { useImpersonateAccount } from "@fantohm/shared-web3";
import {
  useGetListingsQuery,
  useGetLoansQuery,
  useGetNftAssetsQuery,
  useGetRentalsQuery,
  useLazyGetRentalRequestsQuery,
} from "../../../api/backend-api";
import AssetList from "../../../components/asset-list/asset-list";
import { RootState } from "../../../store";
import { selectAssetsByQuery } from "../../../store/selectors/asset-selectors";
import {
  Asset,
  AssetStatus,
  BackendLoanQueryParams,
  BackendNftAssetsQueryParams,
  FrontendAssetFilterQuery,
  LoanStatus,
  RentalRequestType,
  RentalStatus,
} from "../../../types/backend-types";
import "./my-account-assets.module.scss";
import style from "../../../components/asset-filter/borrower-asset-filter/borrower-asset-filter.module.scss";
import { ListingQueryParam } from "../../../store/reducers/interfaces";

export function MyAccountAssets() {
  const params = useParams();
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const { user } = useSelector((state: RootState) => state.backend);
  const walletAddress = useMemo(() => {
    return !!params["walletAddress"] && params["walletAddress"].length > 1
      ? params["walletAddress"]
      : user.address ?? "";
  }, [user, params["walletAddress"]]);
  const address = isImpersonating ? impersonateAddress : walletAddress;

  const take = 48;
  const [status, setStatus] = useState<string>("All");
  const [continuation, setContinuation] = useState("");
  const [hasNext, setHasNext] = useState(true);
  const isOpenseaUp = useSelector((state: RootState) => state.app.isOpenseaUp);

  // query to pass to opensea to pull data
  const [osQuery, setOsQuery] = useState<BackendNftAssetsQueryParams>({
    limit: take,
    walletAddress: address,
  });

  const [trigger] = useLazyGetRentalRequestsQuery();
  const { rentalRequests } = useSelector((state: RootState) => state.rentalRequests);

  // query to use on frontend to filter cached results and ultimately display
  const [feQuery, setFeQuery] = useState<FrontendAssetFilterQuery>({
    status: "All",
    wallet: address,
  });

  // query to use on backend api call, to pull data we have
  const [beQuery, setBeQuery] = useState<ListingQueryParam>({
    skip: 0,
    take: take,
  });

  // query assets in escrow
  const [loansQuery, setLoansQuery] = useState<BackendLoanQueryParams>({
    skip: 0,
    take: take,
    walletAddress: address,
    status: LoanStatus.Active,
  });

  const myAssets = useSelector((state: RootState) => selectAssetsByQuery(state, feQuery));
  const allMyAssets = useSelector((state: RootState) =>
    selectAssetsByQuery(state, {
      wallet: address,
    })
  );
  const { authSignature } = useSelector((state: RootState) => state.backend);

  // load assets from opensea api
  const { data: npResponse, isLoading: assetsLoading } = useGetNftAssetsQuery(osQuery, {
    skip: !osQuery.walletAddress || !isOpenseaUp,
  });

  const { data: loans } = useGetLoansQuery(loansQuery, {});

  const { isLoading: isActiveRentalsAsLenderLoading, data: activeRentalsAsLender } =
    useGetRentalsQuery(
      {
        sortQuery: "rental.updatedAt:DESC",
        lender: address,
        status: RentalStatus.Inrent,
      },
      {
        skip: !address,
      }
    );
  const { isLoading: isActiveRentalsAsBorrowerLoading, data: activeRentalsAsBorrower } =
    useGetRentalsQuery(
      {
        sortQuery: "rental.updatedAt:DESC",
        borrower: address,
        status: RentalStatus.Inrent,
      },
      {
        skip: !address,
      }
    );
  const isRentalsLoading =
    isActiveRentalsAsLenderLoading || isActiveRentalsAsBorrowerLoading;
  const rentals = [...(activeRentalsAsLender || []), ...(activeRentalsAsBorrower || [])];

  // using the opensea assets, crosscheck with backend api for correlated data
  useGetListingsQuery(beQuery, {
    skip: !beQuery.contractAddresses || !authSignature,
  });

  const getStatusType = (status: string): AssetStatus | "All" => {
    switch (status) {
      case "All":
        return status;
      case "Listed":
        return AssetStatus.Listed;
      case "Rentable":
        return AssetStatus.Rentable;
      case "Unlisted":
        return AssetStatus.Ready;
      case "In Escrow":
        return AssetStatus.Locked;
      case "In Rent":
        return AssetStatus.InRent;
      default:
        return "All";
    }
  };

  const handleStatusChange = useCallback(
    (event: SelectChangeEvent<string>) => {
      if (
        !["All", "Unlisted", "Listed", "Rentable", "In Rent", "In Escrow"].includes(
          event.target.value
        )
      )
        return;
      setStatus(event.target.value);
      const updatedQuery: FrontendAssetFilterQuery = {
        ...feQuery,
        status: getStatusType(event.target.value),
      };
      setFeQuery(updatedQuery);
    },
    [feQuery]
  );

  useEffect(() => {
    const newQuery = {
      ...beQuery,
      contractAddresses: npResponse?.assets?.map((asset: Asset) =>
        (asset.assetContractAddress || "").toString()
      ),
      tokenIds: npResponse?.assets?.map((asset: Asset) =>
        (asset.tokenId || "").toString()
      ),
    };
    setBeQuery(newQuery);
    if (npResponse && npResponse.continuation) {
      setContinuation(npResponse?.continuation || "");
      setHasNext(true);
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
    setOsQuery({
      ...osQuery,
      walletAddress: address,
    });
    setFeQuery({
      ...feQuery,
      wallet: address,
    });
    setLoansQuery({
      ...loansQuery,
      walletAddress: address,
    });
  }, [address]);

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
    if (feQuery.status === AssetStatus.Locked && loans) {
      assets = assetsInEscrow;
    } else if (feQuery.status === AssetStatus.InRent && rentals) {
      assets = rentalAssets;
    } else if (feQuery.status === "All") {
      assets = [
        ...myAssets,
        ...rentalAssets,
        ...assetsInEscrow.filter(
          (asset) => asset.owner.address.toLowerCase() !== address.toLowerCase()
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
                item.lender.address?.toLowerCase() == address?.toLowerCase()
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
        if (feQuery.status === AssetStatus.Rentable) {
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
  }, [rentalRequests, rentals, assetsInEscrow, feQuery.status, myAssets]);

  const fetchMoreData = () => {
    setOsQuery({ ...osQuery, continuation: continuation });
  };

  return (
    <Box className="flex fr fj-c" sx={{ mt: "50px" }}>
      {assetsLoading ? (
        <CircularProgress />
      ) : (
        <Container sx={{ mt: "30px" }} maxWidth="lg">
          <Box className="flex fr fj-fe">
            <Select
              labelId="asset-sort-by"
              label="Sort by"
              defaultValue="Unlisted"
              id="asset-sort-select"
              sx={{
                width: "200px",
                borderRadius: "10px",
                border: "3px solid rgba(0,0,0,0.1)",
                padding: "0 10px 0 20px",
              }}
              onChange={handleStatusChange}
              value={status}
              className={style["sortList"]}
            >
              <MenuItem value="All">All</MenuItem>
              <MenuItem value="Listed">Listed</MenuItem>
              <MenuItem value="Rentable">Rentable</MenuItem>
              <MenuItem value="Unlisted">Unlisted</MenuItem>
              <MenuItem value="In Rent">In Rent</MenuItem>
              <MenuItem value="In Escrow">In Escrow</MenuItem>
            </Select>
          </Box>
          <AssetList
            allAssetsCount={
              allMyAssets.length + assetsInEscrow.length + rentalAssets.length
            }
            assets={assetsToShow}
            type="borrow"
            hasMore={hasNext}
            fetchData={fetchMoreData}
          />
        </Container>
      )}
    </Box>
  );
}

export default MyAccountAssets;
