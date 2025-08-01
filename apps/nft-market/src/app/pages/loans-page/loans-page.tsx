/* eslint-disable @typescript-eslint/no-non-null-assertion */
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
import { useLazyGetListingsQuery } from "../../api/backend-api";
import LenderAssetFilter from "../../components/asset-filter/lender-asset-filter/lender-asset-filter";
import AssetList from "../../components/asset-list/asset-list";
import LoanStatusFilter from "../../components/loan-status-filter/loan-status-filter";
import HeaderBlurryImage from "../../components/header-blurry-image/header-blurry-image";
import { ListingQueryParam } from "../../store/reducers/interfaces";
import { Listing } from "../../types/backend-types";
import style from "./loans-page.module.scss";
import { GridView, ViewList } from "@mui/icons-material";
import AssetListVariant from "../../components/asset-list/asset-list-variant";
import styled from "@emotion/styled";

const take = 6;
export const LoansPage = (): JSX.Element => {
  const [isPending, setPending] = useState(true);
  const [displayListings, setDisplayListings] = useState<Listing[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [skip, setSkip] = useState(0);
  const [query, setQuery] = useState<ListingQueryParam>({
    skip: 0,
    take,
    sortQuery: "asset_listing.createdAt:DESC",
  });
  const [loanMode, setLoanMode] = useState(0);
  const [trigger, listingsResult] = useLazyGetListingsQuery();
  const [showListVariant, setShowListVariant] = useState(false);

  const isDesktop = useMediaQuery("(min-width: 576px)");

  const ViewSwitchBar = styled.div`
    display: flex;
    justify-content: flex-end;
    gap: 1rem;
    padding: 1rem 0;

    button {
      padding: 0.5rem 1rem;
    }
  `;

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
    trigger({ ...query, loanMode, skip: 0, take });
    setPending(true);
    // reset the display array
    setDisplayListings([]);
  }, [JSON.stringify(query), loanMode]);

  /**
   * When listings are returned from the backend, update the display array
   */
  useEffect(() => {
    setPending(false);
    // ignore effect if not successful or no data
    if (!listingsResult.isSuccess) return;
    if (!listingsResult.data.length) {
      setHasNext(false);
      return;
    }

    /**
     * 1. Remove any expired listings
     * 2. Sort owned assets to the top of the list
     * 3. Return the asset from the listing
     */

    // merge the new assets with the existing display array
    setDisplayListings([...displayListings, ...listingsResult.data]);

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
    trigger({ ...query, loanMode, skip: skip + take, take });
    setPending(true);
  };

  return (
    <Container className={style["loansPageContainer"]}>
      <HeaderBlurryImage
        url={
          displayListings && displayListings.length > 0
            ? displayListings[0].asset.imageUrl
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
              collectionAddress={null}
            />
          </Grid>
          <Grid item xs={12} md={9}>
            <LoanStatusFilter loanMode={loanMode} setLoanMode={setLoanMode} />
            {(listingsResult.isLoading || isPending) && (
              <Box className="flex fr fj-c">
                <CircularProgress />
              </Box>
            )}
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
            {displayListings && displayListings.length > 0 && showListVariant && (
              <AssetListVariant
                allAssetsCount={displayListings.length}
                assets={displayListings.map((x) => x.asset)}
                listings={displayListings}
                type="loan"
                fetchData={fetchMoreData}
                hasMore={hasNext}
              />
            )}
            {displayListings && displayListings.length > 0 && !showListVariant && (
              <AssetList
                allAssetsCount={displayListings.length}
                assets={displayListings.map((x) => x.asset)}
                listings={displayListings}
                type="loan"
                fetchData={fetchMoreData}
                hasMore={hasNext}
              />
            )}
            {(!displayListings || displayListings.length === 0) &&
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

export default LoansPage;
