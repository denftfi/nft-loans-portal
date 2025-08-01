import { scrollTo } from "@fantohm/shared-helpers";
import {
  Box,
  CircularProgress,
  Container,
  Grid,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useEffect, useState } from "react";
import {
  queryAssetsFromBackend,
  useLazyGetRentalRequestsQuery,
} from "../../api/backend-api";
import RenterAssetFilter from "../../components/asset-filter/rent-asset-filter/rent-asset-filter";
import AssetList from "../../components/asset-list/asset-list";
import HeaderBlurryImage from "../../components/header-blurry-image/header-blurry-image";
import {
  Asset,
  BackendRentalRequestQueryParams,
  RentalRequestType,
} from "../../types/backend-types";
import style from "./rent-page.module.scss";
import { useRentalDebug } from "../../hooks/use-rental-debug";

const take = 6;
export const RentPage = (): JSX.Element => {
  const [displayAssets, setDisplayAssets] = useState<Asset[]>([]);
  const [requestsCount, setRequestsCount] = useState(0);
  const [hasNext, setHasNext] = useState(true);
  const [skip, setSkip] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [query, setQuery] = useState<BackendRentalRequestQueryParams>({
    skip: 0,
    take,
    sortQuery: "rental_request.createdAt:DESC",
  });
  const [trigger, rentalRequests] = useLazyGetRentalRequestsQuery();

  const isDesktop = useMediaQuery("(min-width: 576px)");
  const isRentalDebug = useRentalDebug();

  useEffect(() => {
    // if we're down the page we should go ahead and scroll back to the top of the results
    if (window.scrollY > 300) {
      scrollTo(300);
    }
    setSkip(0);
    setIsLoading(true);
    trigger({ ...query, skip: 0, take, type: RentalRequestType.TokenRequestByLender });
    setDisplayAssets([]);
  }, [JSON.stringify(query)]);

  useEffect(() => {
    if (!rentalRequests.isSuccess) return;

    setHasNext(true);

    queryAssetsFromBackend(
      rentalRequests.data.map((item) => ({
        contractAddress: item.collection,
        tokenId: item.tokenId,
      }))
    ).then((assets) => {
      const requests = [];
      if (assets) {
        for (let i = 0; i < rentalRequests.data.length; i++) {
          const asset = assets.find(
            (asset) =>
              asset.assetContractAddress?.toLowerCase() ===
                rentalRequests.data[i].collection?.toLowerCase() &&
              asset.tokenId?.toLowerCase() ===
                rentalRequests.data[i].tokenId?.toLowerCase()
          );
          requests.push({
            ...rentalRequests.data[i],
            asset: asset,
          });
        }
      }

      const newAssets: Asset[] = [];
      for (let i = 0; i < requests.length; i++) {
        if (requests[i].asset) {
          const assetToAdd = requests[i].asset!;
          if (
            displayAssets.findIndex(
              (asset) =>
                asset.assetContractAddress?.toLowerCase() ===
                  assetToAdd.assetContractAddress?.toLowerCase() &&
                asset.tokenId?.toLowerCase() === assetToAdd.tokenId?.toLowerCase()
            ) === -1 &&
            newAssets.findIndex(
              (asset) =>
                asset.assetContractAddress?.toLowerCase() ===
                  assetToAdd.assetContractAddress?.toLowerCase() &&
                asset.tokenId?.toLowerCase() === assetToAdd.tokenId?.toLowerCase()
            ) === -1
          ) {
            newAssets.push(assetToAdd);
          }
        }
      }

      setDisplayAssets([...displayAssets, ...newAssets]);
      setIsLoading(false);
    });

    setRequestsCount(requestsCount + rentalRequests.data.length);
    if (rentalRequests.data.length < take) {
      setHasNext(false);
    }
  }, [rentalRequests.data]);

  const fetchMoreData = () => {
    setSkip(skip + take);
    trigger({
      ...query,
      skip: skip + take,
      take,
      type: RentalRequestType.TokenRequestByLender,
    });
  };

  if (!isRentalDebug) {
    return <></>;
  }

  return (
    <Container className={style["lendPageContainer"]}>
      <HeaderBlurryImage
        url={
          displayAssets && displayAssets.length > 0
            ? displayAssets[0].imageUrl
            : undefined
        }
        height="300px"
      />
      <h1>Explore NFTs for Rent</h1>
      <Box sx={{ mt: "3em" }}>
        <Grid container columnSpacing={5}>
          <Grid item xs={12} md={3}>
            <RenterAssetFilter query={query} setQuery={setQuery} />
          </Grid>
          <Grid item xs={12} md={9}>
            {isLoading && (
              <Box className="flex fr fj-c">
                <CircularProgress />
              </Box>
            )}
            {displayAssets && displayAssets.length > 0 && (
              <AssetList
                allAssetsCount={requestsCount}
                assets={displayAssets}
                type="rent"
                fetchData={fetchMoreData}
                hasMore={hasNext}
              />
            )}
            {!isLoading && (!displayAssets || displayAssets.length === 0) && (
              <Typography
                variant="h5"
                component={"h5"}
                color="GrayText"
                sx={{ marginTop: isDesktop ? "200px" : "50px", textAlign: "center" }}
              >
                No items
              </Typography>
            )}
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default RentPage;
