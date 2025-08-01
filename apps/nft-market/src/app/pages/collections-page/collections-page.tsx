/* eslint-disable jsx-a11y/img-redundant-alt */
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Swiper, SwiperSlide } from "swiper/react";
import { useNavigate } from "react-router-dom";
import {
  Grid,
  Box,
  Button,
  Container,
  Typography,
  styled,
  TextField,
  Tooltip,
  IconButton,
  CircularProgress,
} from "@mui/material";
import {
  SearchOutlined,
  CloseOutlined,
  ReportProblem,
  WestOutlined,
  EastOutlined,
  ArrowUpwardOutlined,
  ArrowDownwardOutlined,
} from "@mui/icons-material";
import { Controller, Swiper as SwiperClass } from "swiper";
import { WEthToken } from "@fantohm/shared/images";
import MakeCOffer from "../../components/make-coffer/make-coffer";
import ManageCOffers from "../../components/manage-coffers/manage-coffers";
import {
  useGetCOffersQuery,
  useLazyGetCollectionsQuery,
  useGetCollectionsCountQuery,
  useGetTopCollectionsQuery,
} from "../../api/backend-api";
import { selectCurrencyById } from "../../store/selectors/currency-selectors";
import { useWeb3Context } from "@fantohm/shared-web3";
import { formatCurrency } from "@fantohm/shared-helpers";
import { Collection } from "../../types/backend-types";
import PageButtons from "../../components/page-buttons/page-buttons";
import { currencyInfo, getErc20CurrencyFromAddress } from "../../helpers/erc20Currency";
import BlueChip from "../../../assets/icons/blue-chip.svg";
import { RootState } from "../../store";
import "swiper/swiper-bundle.css";
import style from "./collections-page.module.scss";

const breakpoints = {
  1200: {
    slidesPerView: 3,
    spaceBetween: 20,
  },
  768: {
    slidesPerView: 3,
    spaceBetween: 20,
  },
  640: {
    slidesPerView: 2,
    spaceBetween: 20,
  },
  320: {
    slidesPerView: 1,
    spaceBetween: 20,
  },
};

export const StyledTextField = styled(TextField)(({ theme }) => ({
  marginBottom: "25px",
  width: "100%",
  borderRadius: "30px",
  border: "3px solid rgba(0,0,0,0.1)",
  "& .MuiOutlinedInput-root": {
    borderRadius: "30px",
  },
  "& .MuiInputBase-input": {
    paddingLeft: "10px",
    paddingRight: "10px",
  },
  "& .close:hover": {
    cursor: "pointer",
  },
}));

const defaultQuery = { take: 10, verified: true, sortQuery: "collection.id:ASC" };

export const CollectionsPage = (): JSX.Element => {
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const navigate = useNavigate();
  const { address } = useWeb3Context();
  const [keyword, setKeyword] = useState("");
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | undefined>();
  const [isFocus, setIsFocus] = useState(false);
  const [curCollection, setCurCollection] = useState<Collection | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [trendingSwiper, setTrendingSwiper] = useState<SwiperClass | undefined>(
    undefined
  );
  const [trendingIndex, setTrendingIndex] = useState(0);
  const [topSwiper, setTopSwiper] = useState<SwiperClass | undefined>(undefined);
  const [topIndex, setTopIndex] = useState(0);
  const [page, setPage] = useState(0);
  const [isLoading, setLoading] = useState(true);
  const [sortIndex, setSortIndex] = useState(0);
  const [trigger, collectionsData] = useLazyGetCollectionsQuery({});
  const { data: collectionsCount } = useGetCollectionsCountQuery({
    keyword,
    verified: true,
  });
  const { data: topCollections } = useGetTopCollectionsQuery(true);
  const { data: trendingCollections } = useGetTopCollectionsQuery(undefined);
  const { data: coffers } = useGetCOffersQuery({ isActive: true });
  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, "WETH_ADDRESS")
  );

  useEffect(() => {
    trigger({ ...defaultQuery, keyword, skip: 0 });
    setCollections([]);
  }, []);

  useEffect(() => {
    if (!collectionsData.isSuccess || !collectionsData.data.length) {
      if (keyword.length > 0) setCollections([]);
      setLoading(false);
      return;
    }

    setCollections(collectionsData.data);
    setLoading(false);
  }, [collectionsData.data]);

  const onChangeKeyword = (value: string) => {
    setKeyword(value);
    if (typingTimeout) clearTimeout(typingTimeout);
    setTypingTimeout(
      setTimeout(() => trigger({ ...defaultQuery, keyword: value }), 1500)
    );
  };

  const handleViewAll = (collection: string) =>
    navigate(`/lend?collection=${collection?.toLowerCase()}`);

  const handleClickCollection = (collection: Collection) => setCurCollection(collection);

  const handleClose = () => setCurCollection(null);

  const handleCustomSort = (index: number) => {
    const finalIndex = sortIndex !== index ? index : index + 5;
    setSortIndex(finalIndex);
    trigger({ ...defaultQuery, keyword, skip: page * 10, ...getSortQuery(finalIndex) });
  };

  const getSortQuery = (sort: number) => {
    if (sort === 0) return {};
    const index = sort - 1;
    const type = [
      "collection.name",
      "collection.floorPrice",
      "collection.bestOfferUSD",
      "collection.supply",
      "collection.openListingCount",
    ][index % 5];
    const dir = ["ASC", "DESC"][Math.floor(index / 5)];
    return { sortQuery: type + ":" + dir };
  };

  const getMyActiveCOffers = (collection: Collection | null) =>
    (coffers || []).filter(
      (x) =>
        x.collection.toLowerCase() === collection?.contractAddress.toLowerCase() &&
        x.lender.address.toLowerCase() === address.toLowerCase()
    );

  const onSlide = (swiper: SwiperClass, right: boolean) =>
    right ? swiper.slideNext() : swiper.slidePrev();

  return (
    <Container className={style["collectionsPageContainer"]} maxWidth={`xl`}>
      <Box className="flex fr ai-c fj-sb" sx={{ mt: "5rem" }}>
        <Typography fontSize="32px">Trending collections</Typography>
        <Box className="flex fr ai-c">
          <IconButton
            sx={{ mr: "1rem", color: themeType === "light" ? "#1B2023" : "lightgray" }}
            onClick={() => (trendingSwiper ? onSlide(trendingSwiper, false) : null)}
            disabled={trendingIndex === 0}
          >
            <WestOutlined />
          </IconButton>
          <IconButton
            sx={{ mr: "1rem", color: themeType === "light" ? "#1B2023" : "lightgray" }}
            onClick={() => (trendingSwiper ? onSlide(trendingSwiper, true) : null)}
            disabled={trendingIndex === (trendingCollections || []).length - 3}
          >
            <EastOutlined />
          </IconButton>
        </Box>
      </Box>
      <Box sx={{ mt: "1em", overflow: "auto" }}>
        <Swiper
          slidesPerView={3}
          breakpoints={breakpoints}
          onSwiper={setTrendingSwiper}
          modules={[Controller]}
          controller={{ control: trendingSwiper }}
          onSlideChange={() => setTrendingIndex(trendingSwiper?.activeIndex || 0)}
        >
          {(trendingCollections || []).map((collection, index) => {
            const bestCurrency = collection.bestOfferCurrency
              ? getErc20CurrencyFromAddress(collection.bestOfferCurrency)
              : currencyInfo["WETH_ADDRESS"];

            return (
              <SwiperSlide key={`trending-${index}`}>
                <Box
                  onClick={() => handleClickCollection(collection)}
                  sx={{
                    margin: "0.5em",
                    width: "95%",
                    height: "250px",
                    borderRadius: "20px",
                    boxShadow: "0 0 10px #7e9aa92b",
                    userSelect: "none",
                    cursor: "pointer",
                    background: themeType === "light" ? "white" : "#1B2023",
                  }}
                >
                  <Box
                    sx={{
                      height: "90px",
                      borderRadius: "20px",
                      background: `url(${collection.imageUrl})`,
                      backgroundPositionY: "40%",
                      backgroundSize: "cover",
                      backgroundRepeat: "none",
                    }}
                  />
                  <Box className="flex ai-c" sx={{ mr: "1em" }}>
                    <img
                      src={collection.imageUrl}
                      alt="image"
                      style={{
                        width: "90px",
                        height: "90px",
                        background: "gray",
                        marginTop: "-30px",
                        marginLeft: "20px",
                        borderRadius: "20px",
                        border: "4px solid white",
                      }}
                    />
                    <Tooltip title={collection.name}>
                      <Typography
                        sx={{ ml: "1em", maxWidth: "60%" }}
                        fontWeight={600}
                        noWrap
                      >
                        {collection.name}
                      </Typography>
                    </Tooltip>
                    {collection.verified ? (
                      <img
                        src={BlueChip}
                        style={{
                          width: "fit-content",
                          marginLeft: "5px",
                          marginBottom: "2px",
                        }}
                        alt="blue-chip"
                      />
                    ) : (
                      <ReportProblem />
                    )}
                  </Box>
                  <Box className="flex fr ai-c fj-sb" sx={{ p: "30px", pt: "20px" }}>
                    <Box>
                      <Typography fontSize="14px" sx={{ color: "gray" }}>
                        Floor price
                      </Typography>
                      <Tooltip
                        title={`~ ${formatCurrency(
                          collection.floorPrice * currency?.lastPrice,
                          2
                        )}`}
                      >
                        <Typography
                          fontSize="18px"
                          sx={{ display: "flex", alignItems: "center" }}
                        >
                          <img
                            style={{
                              height: "20px",
                              width: "20px",
                              marginRight: "5px",
                            }}
                            src={WEthToken}
                            alt="Ethereum Token Icon"
                          />
                          {collection.floorPrice.toFixed(2)}
                        </Typography>
                      </Tooltip>
                    </Box>
                    <Box>
                      <Typography
                        fontSize="14px"
                        sx={{ color: "gray", textAlign: "right" }}
                      >
                        Best offer
                      </Typography>
                      <Tooltip title={`~ ${formatCurrency(collection.bestOfferUSD, 2)}`}>
                        <Typography
                          fontSize="18px"
                          sx={{ display: "flex", alignItems: "center" }}
                        >
                          <img
                            style={{
                              height: "20px",
                              width: "20px",
                              marginRight: "5px",
                            }}
                            src={bestCurrency.icon}
                            alt={`${bestCurrency.symbol} Token Icon`}
                          />
                          {collection.bestOffer}
                        </Typography>
                      </Tooltip>
                    </Box>
                  </Box>
                </Box>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </Box>
      <Box className="flex fr ai-c fj-sb" sx={{ mt: "5rem" }}>
        <Typography fontSize="32px">Top collections</Typography>
        <Box className="flex fr ai-c">
          <IconButton
            sx={{ mr: "1rem", color: themeType === "light" ? "#1B2023" : "lightgray" }}
            onClick={() => (topSwiper ? onSlide(topSwiper, false) : null)}
            disabled={topIndex === 0}
          >
            <WestOutlined />
          </IconButton>
          <IconButton
            sx={{ mr: "1rem", color: themeType === "light" ? "#1B2023" : "lightgray" }}
            onClick={() => (topSwiper ? onSlide(topSwiper, true) : null)}
            disabled={topIndex === (topCollections || []).length - 3}
          >
            <EastOutlined />
          </IconButton>
        </Box>
      </Box>
      <Box sx={{ mt: "1em", overflow: "auto" }}>
        <Swiper
          slidesPerView={3}
          breakpoints={breakpoints}
          onSwiper={setTopSwiper}
          modules={[Controller]}
          controller={{ control: topSwiper }}
          onSlideChange={() => setTopIndex(topSwiper?.activeIndex || 0)}
        >
          {(topCollections || []).map((collection, index) => {
            const bestCurrency = collection.bestOfferCurrency
              ? getErc20CurrencyFromAddress(collection.bestOfferCurrency)
              : currencyInfo["WETH_ADDRESS"];

            return (
              <SwiperSlide key={`top-${index}`}>
                <Box
                  onClick={() => handleClickCollection(collection)}
                  sx={{
                    margin: "0.5em",
                    width: "95%",
                    height: "250px",
                    borderRadius: "20px",
                    boxShadow: "0 0 10px #7e9aa92b",
                    userSelect: "none",
                    cursor: "pointer",
                    background: themeType === "light" ? "white" : "#1B2023",
                  }}
                >
                  <Box
                    sx={{
                      height: "90px",
                      borderRadius: "20px",
                      background: `url(${collection.imageUrl})`,
                      backgroundPositionY: "40%",
                      backgroundSize: "cover",
                      backgroundRepeat: "none",
                    }}
                  />
                  <Box className="flex ai-c" sx={{ mr: "1em" }}>
                    <img
                      src={collection.imageUrl}
                      alt="image"
                      style={{
                        width: "90px",
                        height: "90px",
                        background: "gray",
                        marginTop: "-30px",
                        marginLeft: "20px",
                        borderRadius: "20px",
                        border: "4px solid white",
                      }}
                    />
                    <Tooltip title={collection.name}>
                      <Typography
                        sx={{ ml: "1em", maxWidth: "60%" }}
                        fontWeight={600}
                        noWrap
                      >
                        {collection.name}
                      </Typography>
                    </Tooltip>
                    {collection.verified ? (
                      <img
                        src={BlueChip}
                        style={{
                          width: "fit-content",
                          marginLeft: "5px",
                          marginBottom: "2px",
                        }}
                        alt="blue-chip"
                      />
                    ) : (
                      <ReportProblem />
                    )}
                  </Box>
                  <Box className="flex fr ai-c fj-sb" sx={{ p: "30px", pt: "20px" }}>
                    <Box>
                      <Typography fontSize="14px" sx={{ color: "gray" }}>
                        Floor price
                      </Typography>
                      <Tooltip
                        title={`~ ${formatCurrency(
                          collection.floorPrice * currency?.lastPrice,
                          2
                        )}`}
                      >
                        <Typography
                          fontSize="18px"
                          sx={{ display: "flex", alignItems: "center" }}
                        >
                          <img
                            style={{
                              height: "20px",
                              width: "20px",
                              marginRight: "5px",
                            }}
                            src={WEthToken}
                            alt="Ethereum Token Icon"
                          />
                          {collection.floorPrice.toFixed(2)}
                        </Typography>
                      </Tooltip>
                    </Box>
                    <Box>
                      <Typography
                        fontSize="14px"
                        sx={{ color: "gray", textAlign: "right" }}
                      >
                        Best offer
                      </Typography>
                      <Tooltip title={`~ ${formatCurrency(collection.bestOfferUSD, 2)}`}>
                        <Typography
                          fontSize="18px"
                          sx={{ display: "flex", alignItems: "center" }}
                        >
                          <img
                            style={{
                              height: "20px",
                              width: "20px",
                              marginRight: "5px",
                            }}
                            src={bestCurrency.icon}
                            alt={`${bestCurrency.symbol} Token Icon`}
                          />
                          {collection.bestOffer}
                        </Typography>
                      </Tooltip>
                    </Box>
                  </Box>
                </Box>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </Box>
      <Typography fontSize="32px" sx={{ mt: "5rem" }}>
        All collections
      </Typography>
      <Box sx={{ mt: "1em", overflow: "auto" }}>
        <StyledTextField
          value={keyword}
          onChange={(e) => onChangeKeyword(e.target.value)}
          onFocus={() => setIsFocus(true)}
          onBlur={() => setIsFocus(false)}
          placeholder="Search by Collections"
          InputProps={{
            startAdornment: <SearchOutlined color={isFocus ? "primary" : "disabled"} />,
            endAdornment:
              keyword.length > 0 ? (
                <CloseOutlined onClick={() => onChangeKeyword("")} className="close" />
              ) : null,
          }}
        />
        <Grid item md={12} sm={12} xs={12} sx={{ overflow: "auto" }}>
          <Box
            className="flex ai-c fj-sb"
            sx={{ color: "gray", px: "30px", py: "15px", minWidth: "1000px" }}
          >
            <Box
              className="flex fr ai-c"
              sx={{ flex: 3, minWidth: "200px", cursor: "pointer" }}
              onClick={() => handleCustomSort(1)}
            >
              <Typography>Collection</Typography>
              &nbsp;
              {sortIndex === 1 ? (
                <ArrowUpwardOutlined />
              ) : (
                sortIndex === 6 && <ArrowDownwardOutlined />
              )}
            </Box>
            <Box
              className="flex fr ai-c flex-1"
              sx={{ cursor: "pointer" }}
              onClick={() => handleCustomSort(2)}
            >
              <Typography>Floor price</Typography>
              &nbsp;
              {sortIndex === 2 ? (
                <ArrowUpwardOutlined />
              ) : (
                sortIndex === 7 && <ArrowDownwardOutlined />
              )}
            </Box>
            <Box
              className="flex fr ai-c flex-1"
              sx={{ cursor: "pointer" }}
              onClick={() => handleCustomSort(3)}
            >
              <Typography>Best offer</Typography>
              &nbsp;
              {sortIndex === 3 ? (
                <ArrowUpwardOutlined />
              ) : (
                sortIndex === 8 && <ArrowDownwardOutlined />
              )}
            </Box>
            <Box
              className="flex fr ai-c flex-1"
              sx={{ cursor: "pointer" }}
              onClick={() => handleCustomSort(4)}
            >
              <Typography>Items</Typography>
              &nbsp;
              {sortIndex === 4 ? (
                <ArrowUpwardOutlined />
              ) : (
                sortIndex === 9 && <ArrowDownwardOutlined />
              )}
            </Box>
            <Box
              className="flex fr ai-c flex-1"
              sx={{ cursor: "pointer" }}
              onClick={() => handleCustomSort(5)}
            >
              <Typography>Listed</Typography>
              &nbsp;
              {sortIndex === 5 ? (
                <ArrowUpwardOutlined />
              ) : (
                sortIndex === 10 && <ArrowDownwardOutlined />
              )}
            </Box>
            <Typography className="flex-1">&nbsp;</Typography>
            <Typography className="flex-1">&nbsp;</Typography>
          </Box>
          <Grid item className="flex fc" sx={{ minWidth: "1000px" }}>
            {isLoading ? (
              <CircularProgress
                className="flex as-c"
                size={"1.75em"}
                sx={{ m: "2rem" }}
              />
            ) : (
              <>
                {collections.map((collection, index) => {
                  const haveSome = getMyActiveCOffers(collection).length > 0;
                  const bestCurrency = collection.bestOfferCurrency
                    ? getErc20CurrencyFromAddress(collection.bestOfferCurrency)
                    : currencyInfo["WETH_ADDRESS"];

                  return (
                    <Box
                      key={`all-${index}`}
                      className="flex fr ai-c fj-sb"
                      sx={{
                        borderRadius: "30px",
                        px: "30px",
                        py: "20px",
                        mb: "10px",
                        boxShadow: "0 0 10px #7e9aa92b",
                        background: themeType === "light" ? "white" : "#1B2023",
                      }}
                    >
                      <Box className="flex ai-c" sx={{ flex: 3, minWidth: "200px" }}>
                        <img
                          src={collection.imageUrl}
                          alt="image"
                          style={{
                            width: "70px",
                            height: "70px",
                            background: "gray",
                            borderRadius: "20px",
                            border: "4px solid white",
                          }}
                        />
                        <Tooltip title={collection.name}>
                          <Typography
                            sx={{ ml: "1em", maxWidth: "60%" }}
                            fontWeight={600}
                            noWrap
                          >
                            {collection.name}
                          </Typography>
                        </Tooltip>
                        {collection.verified ? (
                          <img
                            src={BlueChip}
                            style={{
                              width: "fit-content",
                              marginLeft: "15px",
                            }}
                            alt="blue-chip"
                          />
                        ) : (
                          <ReportProblem />
                        )}
                      </Box>
                      <Box className="flex-1 flex fj-fs">
                        <Tooltip
                          title={`~ ${formatCurrency(
                            collection.floorPrice * currency?.lastPrice,
                            2
                          )}`}
                        >
                          <Typography
                            className="flex ai-c"
                            fontSize="18px"
                            sx={{
                              px: "1rem",
                              py: "0.5rem",
                              background: "#627EEA10",
                              borderRadius: "20px",
                            }}
                          >
                            <img
                              style={{
                                height: "20px",
                                width: "20px",
                                marginRight: "5px",
                              }}
                              src={WEthToken}
                              alt="Ethereum Token Icon"
                            />
                            {collection.floorPrice.toFixed(2)}
                          </Typography>
                        </Tooltip>
                      </Box>
                      <Box className="flex-1 flex fj-fs">
                        <Tooltip
                          title={`~ ${formatCurrency(collection.bestOfferUSD, 2)}`}
                        >
                          <Typography
                            className="flex ai-c"
                            fontSize="18px"
                            sx={{
                              px: "1rem",
                              py: "0.5rem",
                              background: "#627EEA10",
                              borderRadius: "20px",
                            }}
                          >
                            <img
                              style={{
                                height: "20px",
                                width: "20px",
                                marginRight: "5px",
                              }}
                              src={bestCurrency.icon}
                              alt={`${bestCurrency.symbol} Token Icon`}
                            />
                            {collection.bestOffer}
                          </Typography>
                        </Tooltip>
                      </Box>
                      <Typography className="flex-1">{collection.supply}</Typography>
                      <Typography className="flex-1">
                        {collection.openListingCount}
                      </Typography>
                      <Typography className="flex-1 ai-c">
                        <Button
                          sx={{
                            color: "white !important",
                            background:
                              (themeType === "light" ? "black" : "#374FFF") +
                              " !important",
                            borderRadius: "20px",
                            height: "40px",
                            p: "0px",
                            px: "10px",
                            mr: "10px",
                          }}
                          onClick={() => handleViewAll(collection.contractAddress)}
                        >
                          View all
                        </Button>
                      </Typography>
                      <Typography className="flex-1 ai-c">
                        <Button
                          sx={{
                            color: "white !important",
                            background:
                              (themeType === "light" ? "black" : "#374FFF") +
                              " !important",
                            borderRadius: "20px",
                            height: "40px",
                            p: "0px",
                            px: "10px",
                          }}
                          onClick={() => handleClickCollection(collection)}
                        >
                          {haveSome ? "Manage" : "Make offer"}
                        </Button>
                      </Typography>
                    </Box>
                  );
                })}
              </>
            )}
          </Grid>
        </Grid>
      </Box>
      <PageButtons
        sx={{ px: "2rem", my: "0.5rem" }}
        page={page}
        count={Math.ceil((collectionsCount || 0) / 10)}
        goTo={(p) => {
          setPage(p);
          setLoading(true);
          setCollections([]);
          trigger({ ...defaultQuery, keyword, skip: p * 10, ...getSortQuery(sortIndex) });
        }}
      />
      {curCollection &&
        (getMyActiveCOffers(curCollection).length > 0 ? (
          <ManageCOffers
            collection={curCollection}
            onClose={handleClose}
            coffers={getMyActiveCOffers(curCollection)}
            handleViewAll={handleViewAll}
          />
        ) : (
          <MakeCOffer
            collection={curCollection}
            onClose={handleClose}
            handleViewAll={handleViewAll}
          />
        ))}
    </Container>
  );
};

export default CollectionsPage;
