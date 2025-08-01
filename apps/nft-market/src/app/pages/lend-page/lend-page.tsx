import { scrollTo } from "@fantohm/shared-helpers";
import {
  Box,
  Button,
  CircularProgress,
  Container,
  Grid,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useImpersonateAccount } from "@fantohm/shared-web3";
import { useLazyGetListingsQuery } from "../../api/backend-api";
import LenderAssetFilter from "../../components/asset-filter/lender-asset-filter/lender-asset-filter";
import AssetList from "../../components/asset-list/asset-list";
import HeaderBlurryImage from "../../components/header-blurry-image/header-blurry-image";
import { RootState } from "../../store";
import { ListingQueryParam } from "../../store/reducers/interfaces";
import { Asset, Listing, ListingStatus } from "../../types/backend-types";
import style from "./lend-page.module.scss";
import styled from "@emotion/styled";
import { GridView, ViewList } from "@mui/icons-material";
import AssetListVariant from "../../components/asset-list/asset-list-variant";

const ViewSwitchBar = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1rem 0;

  button {
    padding: 0.5rem 1rem;
  }
`;

const take = 6;
export const LendPage = (): JSX.Element => {
  const [isPending, setPending] = useState(true);
  const [displayAssets, setDisplayAssets] = useState<Asset[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [skip, setSkip] = useState(0);
  const [query, setQuery] = useState<ListingQueryParam>({
    skip: 0,
    take,
    contractAddresses: [],
    status: ListingStatus.Listed,
    sortQuery: "asset_listing.createdAt:DESC",
  });
  const { user } = useSelector((state: RootState) => state.backend);
  const [trigger, listingsResult] = useLazyGetListingsQuery();
  const [showListVariant, setShowListVariantState] = useState(
    localStorage.getItem("show-list-variant") === "on"
  );
  const setShowListVariant = (value: boolean) => {
    localStorage.setItem("show-list-variant", value ? "on" : "off");
    setShowListVariantState(value);
  };
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const userAddress = isImpersonating ? impersonateAddress : user.address;

  const url = new URL(window.location.href);
  const collectionAddress = url.searchParams.get("collection");

  const isDesktop = useMediaQuery("(min-width: 576px)");

  /**
   * Fetch listings from backend when query changes
   */
  useEffect(() => {
    // if we're down the page we should go ahead and scroll back to the top of the results
    if (window.scrollY > 300) {
      scrollTo(300);
    }
    // new query, back to page 1
    setSkip(0);
    // fetch listings
    trigger({ ...query, skip: 0, take, includeExpired: false });
    setPending(true);
    // reset the display array
    setDisplayAssets([]);
  }, [query.take, query.skip, query.status, query.contractAddresses]);

  /**
   * When listings are returned from the backend, update the display array
   */
  useEffect(() => {
    // ignore effect if not successful or no data
    setPending(false);
    if (!listingsResult.isSuccess) return;
    if (!listingsResult.data.length) {
      setHasNext(false);
      return;
    }

    const listings = listingsResult.data;

    /**
     * 1. Remove any expired listings
     * 2. Sort owned assets to the top of the list
     * 3. Return the asset from the listing
     */
    const newAssets: Asset[] = listings
      .filter(
        (listing: Listing) =>
          new Date(listing.term.expirationAt).getTime() >= new Date().getTime()
      )
      .filter((x) =>
        collectionAddress
          ? collectionAddress?.toLowerCase() ===
            x.asset.assetContractAddress?.toLowerCase()
          : true
      )
      .sort((a, b) => {
        if (a.asset.owner.address.toLowerCase() === userAddress?.toLowerCase()) {
          return 1;
        } else if (b.asset.owner.address.toLowerCase() === userAddress?.toLowerCase()) {
          return -1;
        }
        return 0;
      })
      .map((listing: Listing): Asset => {
        return listing.asset;
      });

    // merge the new assets with the existing display array
    setDisplayAssets([...displayAssets, ...newAssets]);

    // if the API returned less than the take amount
    // or if the API returned a zero response
    if (listingsResult.data.length < take) {
      setHasNext(false);
    } else {
      setHasNext(true);
    }
  }, [listingsResult.data]);

  /**
   * Function used by the infinite scroll component to fetch more assets
   */
  const fetchMoreData = () => {
    setSkip(skip + take);
    trigger({ ...query, skip: skip + take, take, includeExpired: false });
    setPending(true);
  };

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
      <h1>Explore loan requests</h1>
      <Box sx={{ mt: "3em" }}>
        <Grid container columnSpacing={5}>
          <Grid item xs={12} md={3}>
            <LenderAssetFilter
              query={query}
              setQuery={setQuery}
              collectionAddress={collectionAddress}
            />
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
            {(listingsResult.isLoading || isPending) && (
              <Box className="flex fr fj-c">
                <CircularProgress />
              </Box>
            )}
            {displayAssets && displayAssets.length > 0 && showListVariant && (
              <AssetListVariant
                allAssetsCount={displayAssets.length}
                assets={displayAssets}
                type="lend"
                fetchData={fetchMoreData}
                hasMore={hasNext}
              />
            )}
            {displayAssets && displayAssets.length > 0 && !showListVariant && (
              <AssetList
                allAssetsCount={displayAssets.length}
                assets={displayAssets}
                type="lend"
                fetchData={fetchMoreData}
                hasMore={hasNext}
              />
            )}
            {(!displayAssets || displayAssets.length === 0) &&
              !listingsResult.isLoading &&
              !isPending && (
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

export default LendPage;
