/* eslint-disable jsx-a11y/img-redundant-alt */
/* eslint-disable @typescript-eslint/no-non-null-assertion */
import {
  Box,
  Button,
  Dialog,
  IconButton,
  Popover,
  Skeleton,
  TextField,
  Typography,
  Link,
  useMediaQuery,
  Paper,
  Avatar,
  CircularProgress,
  Grid,
} from "@mui/material";
import {
  ArrowDownwardOutlined,
  CancelOutlined,
  InfoOutlined,
  MoreHorizOutlined,
} from "@mui/icons-material";
import { BaseSyntheticEvent, useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import {
  isDev,
  prettifySeconds,
  loadErc20Balance,
  selectErc20BalanceByAddress,
  useWeb3Context,
} from "@fantohm/shared-web3";
import { utils } from "ethers";
import { addressEllipsis, formatCurrency } from "@fantohm/shared-helpers";
import BlueChip from "../../../assets/icons/blue-chip.svg";
import etherScan from "../../../assets/icons/etherscan.svg";
import etherScanDark from "../../../assets/icons/etherscan-dark.svg";
import openSea from "../../../assets/icons/opensea-icon.svg";
import grayArrowRightUp from "../../../assets/icons/gray-arrow-right-up.svg";
import tmpAvatar from "../../../assets/images/profile-placeholder.png";
import { AppDispatch, RootState } from "../../store";
import { addAlert } from "../../store/reducers/app-slice";
import { selectAssetByAddress } from "../../store/selectors/asset-selectors";
import { selectCurrencyById } from "../../store/selectors/currency-selectors";
import {
  useGetCollectionsQuery,
  useGetNftAssetQuery,
  useGetNftPriceQuery,
} from "../../api/backend-api";
import { CollectibleMediaType } from "../../types/backend-types";
import { useWalletAsset } from "../../hooks/use-wallet-asset";
import PriceInfo from "../../components/asset-details/price-info/price-info";
import { EthToken } from "@fantohm/shared/images";
import { bid } from "../../store/reducers/auction-slice";
import { desiredNetworkId } from "../../constants/network";
import PageButtons from "../../components/page-buttons/page-buttons";
import style from "./auction-page.module.scss";

export const AuctionPage = (): JSX.Element => {
  const params = useParams();
  const contractAddress = params["contractAddress"] || "";
  const tokenId = params["tokenId"] || "";

  const dispatch: AppDispatch = useDispatch();
  const { address, provider } = useWeb3Context();
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const [flagMoreDropDown, setFlagMoreDropDown] = useState<null | HTMLElement>(null);
  const [amount, setAmount] = useState("0");
  const [isBidding, setBidding] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [page, setPage] = useState(0);

  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, "WETH_ADDRESS")
  );

  const currencyBalance = useSelector((state: RootState) =>
    selectErc20BalanceByAddress(state, {
      walletAddress: address,
      currencyAddress: currency?.currentAddress || "",
    })
  );

  useEffect(() => {
    if (!currency) return;
    dispatch(
      loadErc20Balance({
        networkId: desiredNetworkId,
        address,
        currencyAddress: currency.currentAddress,
      })
    );
  }, [currency]);

  const { data: collections } = useGetCollectionsQuery({});

  // find asset from store
  const assetInfo = useSelector((state: RootState) =>
    selectAssetByAddress(state, { contractAddress, tokenId })
  );

  const { data: nftPrices } = useGetNftPriceQuery({
    collection: contractAddress,
    tokenId,
  });

  const asset = useWalletAsset(contractAddress, tokenId);

  // load asset data from backend
  const { data: npResponse } = useGetNftAssetQuery(
    { contractAddress, tokenId },
    { skip: !params["contractAddress"] || !params["tokenId"] }
  );

  const handleAmountChange = (newAmount: string) => {
    const [integerPart, decimalPart] = newAmount.split(".");
    if (
      currency?.decimals &&
      decimalPart?.length &&
      decimalPart?.length > currency?.decimals
    ) {
      setAmount(integerPart + "." + decimalPart.substring(0, currency?.decimals));
    } else {
      setAmount(newAmount);
    }
  };

  const openMoreDropDown = (event: React.MouseEvent<HTMLButtonElement>) =>
    setFlagMoreDropDown(event.currentTarget);

  const viewLinks = [
    {
      startIcon: themeType === "dark" ? etherScanDark : etherScan,
      alt: "EtherScan",
      title: "View on Etherscan",
      url: `https://${
        isDev ? "goerli." : ""
      }etherscan.io/token/${contractAddress}?a=${tokenId}`,
      endIcon: grayArrowRightUp,
    },
    {
      startIcon: openSea,
      alt: "OpenSea",
      title: "View on OpenSea",
      url: `${
        !isDev
          ? "https://opensea.io/assets/ethereum/"
          : "https://testnets.opensea.io/assets/goerli/"
      }${contractAddress}/${tokenId}`,
      endIcon: grayArrowRightUp,
    },
  ];

  const customButtonStyle = (disabled = false) => ({
    color: (disabled ? "#7E9AA9" : "white") + " !important",
    background:
      (disabled ? "#7E9AA910" : themeType === "light" ? "black" : "#374FFF") +
      " !important",
  });

  const handleBid = () => setBidding(true);

  const onBid = async () => {
    if (!provider || utils.parseEther(amount).isZero()) return;

    setIsPending(true);

    try {
      await dispatch(
        bid({
          id: "1",
          amount: utils.parseEther(amount).toString(),
          provider,
          networkId: desiredNetworkId,
        })
      );
      dispatch(addAlert({ message: "Place a bid successfully." }));
    } catch (e) {
      console.log(e);
    } finally {
      setBidding(false);
      setIsPending(false);
    }
  };

  const isTablet = useMediaQuery("(min-width:576px)");

  const activities = [
    { address: "0x123456789", amount: utils.parseEther("14.56"), timeAgo: 2700 },
    { address: "0x123456789", amount: utils.parseEther("14.1"), timeAgo: 7200 },
    { address: "0x123456789", amount: utils.parseEther("13.8"), timeAgo: 10800 },
    { address: "0x123456789", amount: utils.parseEther("13.4"), timeAgo: 21600 },
  ];

  return (
    <Box className={style["auctionContainer"]}>
      <Grid item container columnSpacing={2} rowSpacing={4}>
        {asset ? (
          <>
            <Box sx={{ display: { sm: "block", md: "none" } }}>
              <Box sx={{ display: "flex", mx: "20px", alignItems: "center" }}>
                {collections
                  ?.filter(
                    (collection) =>
                      collection.contractAddress === asset?.assetContractAddress
                  )
                  .map((collection, index) => (
                    <Typography
                      sx={{ color: "#374FFF", display: "flex", marginTop: "20px" }}
                      key={`${collection.slug}_${index}`}
                    >
                      {collection.slug}
                      {/* {(isDev ||
                        asset?.collection?.safelist_request_status === "verified") && ( */}
                      <img
                        src={BlueChip}
                        style={{ width: "fit-content", marginLeft: "10px" }}
                        alt="blue-chip"
                      />
                      {/* )} */}
                    </Typography>
                  ))}
              </Box>
              <Box className="flex fr ai-c">
                <h1 style={{ marginLeft: "20px", fontSize: "1.5rem" }}>{asset.name}</h1>
                <IconButton
                  sx={{
                    position: "relative",
                    zIndex: 10,
                    marginLeft: "1rem",
                  }}
                  className={style["moreButton"]}
                  aria-haspopup="true"
                  aria-expanded={flagMoreDropDown ? "true" : undefined}
                  onClick={openMoreDropDown}
                >
                  <MoreHorizOutlined sx={{ color: "gray" }} />
                </IconButton>
              </Box>
            </Box>
            <Grid item md={2} />
            <Grid item md={4} xs={12} sm={12}>
              <Box sx={{ p: "10px" }}>
                <Box className={style["imgContainer"]}>
                  {asset.mediaType === CollectibleMediaType.Video && asset.videoUrl && (
                    <video controls autoPlay loop>
                      <source src={asset.videoUrl} />
                    </video>
                  )}
                  {asset.mediaType === CollectibleMediaType.Gif && asset.gifUrl && (
                    <img src={asset.gifUrl || ""} alt={asset.name || "unknown"} />
                  )}
                  {asset.mediaType === CollectibleMediaType.ThreeD && asset.threeDUrl && (
                    <img src={asset.threeDUrl || ""} alt={asset.name || "unknown"} />
                  )}
                  {asset.mediaType === CollectibleMediaType.Image && asset.imageUrl && (
                    <img src={asset.imageUrl || ""} alt={asset.name || "unknown"} />
                  )}
                  {asset.mediaType === CollectibleMediaType.Audio && asset.videoUrl && (
                    <Box sx={{ width: "100%", background: "#dfdada" }}>
                      <img src={asset.imageUrl || ""} alt={asset.name || "unknown"} />
                      <audio
                        controls
                        src={asset.videoUrl}
                        autoPlay={true}
                        className={style["audio"]}
                      />
                    </Box>
                  )}
                  {asset.mediaType === CollectibleMediaType.Html && asset.videoUrl && (
                    <iframe src={asset.videoUrl} className={style["iframe"]} />
                  )}
                </Box>
              </Box>
            </Grid>
            <Grid item md={4} xs={12} sm={12}>
              <Box sx={{ p: "10px" }}>
                <Box sx={{ display: { xs: "none", sm: "block" } }}>
                  <Box sx={{ display: "flex", my: "5px", alignItems: "center" }}>
                    {collections
                      ?.filter(
                        (collection) =>
                          collection.contractAddress === asset?.assetContractAddress
                      )
                      .map((collection, index) => (
                        <Typography
                          sx={{ color: "#374FFF", display: "flex", marginTop: "20px" }}
                          key={`${collection.slug}_${index}`}
                        >
                          {collection.slug}
                          {/* {(isDev ||
                            asset?.collection?.safelist_request_status ===
                              "verified") && ( */}
                          <img
                            src={BlueChip}
                            style={{ width: "fit-content", marginLeft: "10px" }}
                            alt="blue-chip"
                          />
                          {/* )} */}
                        </Typography>
                      ))}
                  </Box>
                  <Box className="flex fr ai-c">
                    <h1 style={{ margin: "0", fontSize: isTablet ? "2rem" : "1.5rem" }}>
                      {asset.name}
                    </h1>
                    <IconButton
                      sx={{
                        position: "relative",
                        zIndex: 10,
                        marginLeft: "1rem",
                      }}
                      className={style["moreButton"]}
                      aria-haspopup="true"
                      aria-expanded={flagMoreDropDown ? "true" : undefined}
                      onClick={openMoreDropDown}
                    >
                      <MoreHorizOutlined sx={{ color: "gray" }} />
                    </IconButton>
                  </Box>
                </Box>
                <Popover
                  id="moreDropDown"
                  open={Boolean(flagMoreDropDown)}
                  anchorEl={flagMoreDropDown}
                  onClose={() => setFlagMoreDropDown(null)}
                  anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "left",
                  }}
                  disableScrollLock={true}
                >
                  {viewLinks.map((link) => (
                    <Link
                      key={link.title}
                      href={link.url}
                      style={{ textDecoration: "none", fontSize: "1em" }}
                      target="_blank"
                      onClick={() => setFlagMoreDropDown(null)}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          mb: "10px",
                        }}
                      >
                        <Box sx={{ display: "flex" }}>
                          <img
                            src={link.startIcon}
                            style={{ width: "24px", marginRight: "15px" }}
                            alt={link.alt}
                          />
                          <Typography
                            variant="h6"
                            style={{
                              fontWeight: "normal",
                              fontSize: "1em",
                            }}
                          >
                            {link.title}
                          </Typography>
                        </Box>
                        <Box sx={{ ml: "10px", mt: "0px" }}>
                          <img
                            src={link.endIcon}
                            style={{ width: "9px" }}
                            alt={link.alt}
                          />
                        </Box>
                      </Box>
                    </Link>
                  ))}
                </Popover>
                {nftPrices && nftPrices.length > 0 && (
                  <Paper
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "24px",
                    }}
                  >
                    <PriceInfo prices={nftPrices} />
                  </Paper>
                )}
                <Box
                  className="flex fr ai-c fj-c"
                  sx={{
                    fontSize: "14px",
                    my: "1rem",
                    width: "100%",
                    height: "50px",
                    borderRadius: "10px",
                    background: "#374FFF10",
                    color: "#374FFF",
                  }}
                >
                  <InfoOutlined fontSize="small" sx={{ mr: "5px" }} /> Only Balance Pass
                  holders can participate.&nbsp;
                  <Typography sx={{ fontSize: "14px", textDecoration: "underline" }}>
                    Learn more.
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: "30px",
                    borderRadius: "30px",
                    boxShadow: "0 0 10px #7e9aa92b",
                    background: themeType === "light" ? "white" : "#1B2023",
                  }}
                >
                  <Box
                    className="flex ai-c fj-sb"
                    sx={{ flexDirection: { xs: "column", sm: "row" } }}
                  >
                    <Box className="w100">
                      <Typography sx={{ color: "#8991A2" }}>Current top bid</Typography>
                      <Typography
                        sx={{ my: "0.5rem", fontSize: "20px", fontWeight: "bold" }}
                      >
                        14.56 ETH
                      </Typography>
                      <Box className="flex fr ai-c">
                        <Avatar
                          src={tmpAvatar}
                          sx={{ width: "20px", height: "20px", marginRight: "10px" }}
                        />
                        <Typography fontSize="small" sx={{ color: "#8991A2" }}>
                          {addressEllipsis("0x123456789")}
                        </Typography>
                      </Box>
                    </Box>
                    <Box
                      sx={{
                        display: {
                          xs: "block",
                          sm: "none",
                        },
                        background: "gray",
                        height: "1px",
                        my: "1rem",
                        opacity: "0.2",
                      }}
                    >
                      &nbsp;
                    </Box>
                    <Box className="w100">
                      <Typography sx={{ color: "#8991A2" }}>Auction ends in</Typography>
                      <Box className="flex fr ai-c">
                        <Box className="flex-1">
                          <Typography
                            sx={{ my: "0.5rem", fontSize: "20px", fontWeight: "bold" }}
                          >
                            48
                          </Typography>
                          <Typography fontSize="small" sx={{ color: "#8991A2" }}>
                            hours
                          </Typography>
                        </Box>
                        <Box className="flex-1">
                          <Typography
                            sx={{ my: "0.5rem", fontSize: "20px", fontWeight: "bold" }}
                          >
                            32
                          </Typography>
                          <Typography fontSize="small" sx={{ color: "#8991A2" }}>
                            mins
                          </Typography>
                        </Box>
                        <Box className="flex-1">
                          <Typography
                            sx={{ my: "0.5rem", fontSize: "20px", fontWeight: "bold" }}
                          >
                            29
                          </Typography>
                          <Typography fontSize="small" sx={{ color: "#8991A2" }}>
                            seconds
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                  <Box sx={{ mt: "1.5em", width: "100%" }}>
                    <Button
                      sx={{ ...customButtonStyle(false), width: "100%", height: "50px" }}
                      onClick={handleBid}
                      variant="contained"
                    >
                      Place a bid
                    </Button>
                  </Box>
                </Box>
              </Box>
            </Grid>
            <Grid item md={2} />
          </>
        ) : (
          <Skeleton variant="rectangular"></Skeleton>
        )}
        <Grid item xs={12} sm={12} md={6}>
          <Box>
            <Typography fontSize="large" sx={{ fontWeight: "bold", mb: "1rem" }}>
              Details
            </Typography>
            <Box
              className="flex fr ai-c fj-sb "
              sx={{
                borderRadius: "30px",
                height: "100px",
                p: "30px",
                mb: "10px",
                boxShadow: "0 0 10px #7e9aa92b",
                background: themeType === "light" ? "white" : "#1B2023",
              }}
            >
              <Typography>Contract Address</Typography>
              <Typography
                className="flex ai-c"
                sx={{ cursor: "pointer" }}
                onClick={() => window.open("https://etherscan.io/")}
              >
                {addressEllipsis("0x23582523a68b")}
                <ArrowDownwardOutlined sx={{ transform: "rotate(-135deg)" }} />
              </Typography>
            </Box>
            <Box
              className="flex fr ai-c fj-sb "
              sx={{
                borderRadius: "30px",
                height: "100px",
                p: "30px",
                mb: "10px",
                boxShadow: "0 0 10px #7e9aa92b",
                background: themeType === "light" ? "white" : "#1B2023",
              }}
            >
              <Typography>Token ID</Typography>
              <Typography
                className="flex ai-c"
                sx={{ cursor: "pointer" }}
                onClick={() => console.log("Token ID Clicked!!")}
              >
                3994
                <ArrowDownwardOutlined sx={{ transform: "rotate(-135deg)" }} />
              </Typography>
            </Box>
            <Box
              className="flex fr ai-c fj-sb "
              sx={{
                borderRadius: "30px",
                height: "100px",
                p: "30px",
                mb: "10px",
                boxShadow: "0 0 10px #7e9aa92b",
                background: themeType === "light" ? "white" : "#1B2023",
              }}
            >
              <Typography>Token Standard</Typography>
              <Typography>ERC-721</Typography>
            </Box>
            <Box
              className="flex fr ai-c fj-sb "
              sx={{
                borderRadius: "30px",
                height: "100px",
                p: "30px",
                mb: "10px",
                boxShadow: "0 0 10px #7e9aa92b",
                background: themeType === "light" ? "white" : "#1B2023",
              }}
            >
              <Typography>Creator Earnings</Typography>
              <Typography>5%</Typography>
            </Box>
          </Box>
        </Grid>
        <Grid item xs={12} sm={12} md={6}>
          <Typography fontSize="large" sx={{ fontWeight: "bold", mb: "1rem" }}>
            Recent activity
          </Typography>
          <Box sx={{ overflow: "auto" }}>
            <Box sx={{ minWidth: "600px" }}>
              {activities.slice(page * 4 + page * 4 + 4).map((activity, index) => (
                <Box
                  key={index}
                  className="flex fr ai-c fj-sb "
                  sx={{
                    borderRadius: "30px",
                    height: "100px",
                    p: "30px",
                    mb: "10px",
                    boxShadow: "0 0 10px #7e9aa92b",
                    background: themeType === "light" ? "white" : "#1B2023",
                  }}
                >
                  <Box className="flex fr ai-c">
                    <Avatar
                      src={tmpAvatar}
                      sx={{ width: "40px", height: "40px", marginRight: "10px" }}
                    />
                    <Box
                      sx={{ color: "#374FFF", cursor: "pointer" }}
                      onClick={() =>
                        window.open("https://etherscan.io/address/" + activity.address)
                      }
                    >
                      <Typography fontSize="medium" sx={{ color: "#374FFF" }}>
                        {addressEllipsis(activity.address)}
                      </Typography>
                      <Typography fontSize="small" sx={{ color: "#8991A2" }}>
                        {addressEllipsis(activity.address)}
                      </Typography>
                    </Box>
                  </Box>
                  <Typography>{utils.formatEther(activity.amount)} ETH</Typography>
                  <Typography className="flex ai-c">
                    {prettifySeconds(Math.round(activity.timeAgo))} ago &nbsp;
                    <ArrowDownwardOutlined sx={{ transform: "rotate(-135deg)" }} />
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Grid>
        <Grid item md={12} sm={12} xs={12}>
          <PageButtons
            sx={{ px: "2rem" }}
            page={page}
            count={Math.ceil(activities.length / 4)}
            goTo={(p) => setPage(p)}
          />
        </Grid>
      </Grid>
      {isBidding && (
        <Dialog
          open
          fullWidth
          sx={{ p: "1.5em" }}
          className={style["dialogContainer"]}
          onClose={() => setBidding(false)}
        >
          <Box className="flex fr fj-c">
            <h1 style={{ margin: "0 0 0.5em 0" }}>Place a bid</h1>
          </Box>
          <Box className="flex fr fj-fe" sx={{ position: "absolute", right: "16px" }}>
            <IconButton onClick={() => setBidding(false)}>
              <CancelOutlined />
            </IconButton>
          </Box>
          <Box
            className={`flex fc ${style["body"]}`}
            sx={{ borderTop: "1px solid #aaaaaa", paddingTop: "1em" }}
          >
            <Box className="flex fc" sx={{ mt: "1em", mb: "2em" }}>
              <Box className="flex fj-sb" sx={{ color: "#aaaaaa", mb: "0.5em" }}>
                <Typography>Amount</Typography>
                <Typography className={style["inputHelper"]}>
                  Balance: {utils.formatEther(currencyBalance)} ETH
                </Typography>
              </Box>
              <Box className={`flex fr ai-c ${style["valueContainer"]}`}>
                <Box className={`flex fr ai-c ${style["leftSide"]}`}>
                  <Box className="flex fr ai-c">
                    <img
                      style={{ height: "28px", width: "28px", marginRight: "5px" }}
                      src={EthToken}
                      alt="Ethereum Token Icon"
                    />
                    ETH
                  </Box>
                </Box>
                <Box className={`flex fr ${style["rightSide"]}`}>
                  <TextField
                    type="number"
                    value={amount}
                    onChange={(e: BaseSyntheticEvent) =>
                      handleAmountChange(e.target.value)
                    }
                    variant="standard"
                    InputProps={{ disableUnderline: true }}
                  />
                  <Typography className={style["amountField"]}>
                    {formatCurrency(Number(amount) * currency?.lastPrice, 2)}
                  </Typography>
                </Box>
              </Box>
              <Box
                className="flex fr ai-c fj-c"
                sx={{
                  fontSize: "14px",
                  my: "2rem",
                  width: "100%",
                  height: "50px",
                  borderRadius: "10px",
                  background: "#8B99AC20",
                  color: themeType === "light" ? "#3D4557" : "gray",
                }}
              >
                <InfoOutlined fontSize="small" sx={{ mr: "5px" }} /> Your bid must be at
                least 14.5 ETH
              </Box>
              {isPending ? (
                <Button variant="contained" disabled>
                  <CircularProgress size={"1.75em"} />
                </Button>
              ) : (
                <Button onClick={onBid} variant="contained" sx={customButtonStyle(false)}>
                  Place a bid
                </Button>
              )}
            </Box>
          </Box>
        </Dialog>
      )}
    </Box>
  );
};

export default AuctionPage;
