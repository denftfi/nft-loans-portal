import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Grid,
  IconButton,
  Link,
  Paper,
  Popover,
  Skeleton,
  SxProps,
  Theme,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { isDev, useWeb3Context } from "@fantohm/shared-web3";
import MoreHorizOutlinedIcon from "@mui/icons-material/MoreHorizOutlined";
import { useDispatch, useSelector } from "react-redux";
import React, { useMemo, useState } from "react";
import "@google/model-viewer";

import {
  useGetCollectionsQuery,
  useGetLoansQuery,
  useGetNftPriceQuery,
  useResetPartialLoanMutation,
} from "../../api/backend-api";
import { useWalletAsset } from "../../hooks/use-wallet-asset";
import { AppDispatch, RootState } from "../../store";
import { addAlert } from "../../store/reducers/app-slice";
import {
  AssetStatus,
  CollectibleMediaType,
  Listing,
  Loan,
  LoanStatus,
  Rental,
  RentalRequest,
} from "../../types/backend-types";
import AssetOwnerTag from "../asset-owner-tag/asset-owner-tag";
import QuickStatus from "./quick-status/quick-status";
import StatusInfo from "./status-info/status-info";
import PriceInfo from "./price-info/price-info";
import grayArrowRightUp from "../../../assets/icons/gray-arrow-right-up.svg";
import etherScan from "../../../assets/icons/etherscan.svg";
import etherScanDark from "../../../assets/icons/etherscan-dark.svg";
import openSea from "../../../assets/icons/opensea-icon.svg";
import BlueChip from "../../../assets/icons/blue-chip.svg";
import RentalOfferForm from "./rental-offer-form/rental-offer-form";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import { addressEllipsis, formatCurrency, recapitalize } from "@fantohm/shared-helpers";
import { ethers } from "ethers";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";
import style from "./asset-details.module.scss";
import { Nullable } from "../../types/backend-types";
import RentalForm from "./rental-form/rental-form";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": MyElementAttributes;
    }

    interface MyElementAttributes {
      src: Nullable<string>;
      poster: Nullable<string>;
      "auto-rotate": Nullable<string>;
      autoplay: Nullable<string>;
      "camera-controls": Nullable<string>;
      "ar-status": Nullable<string>;
    }
  }
}

export interface AssetDetailsProps {
  contractAddress: string;
  tokenId: string;
  listing?: Listing;
  rentalRequest?: RentalRequest;
  rentalOffers?: RentalRequest[];
  rental?: Rental;
  sx?: SxProps<Theme>;
}

export const AssetDetails = ({
  contractAddress,
  tokenId,
  listing,
  rental,
  rentalRequest,
  rentalOffers,
  sx,
}: AssetDetailsProps): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const { address } = useWeb3Context();
  const { authSignature } = useSelector((state: RootState) => state.backend);
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const asset = useWalletAsset(contractAddress, tokenId);
  const [flagMoreDropDown, setFlagMoreDropDown] = useState<null | HTMLElement>(null);
  const { data: collections } = useGetCollectionsQuery({ contractAddress });
  const { data: nftPrices } = useGetNftPriceQuery({
    collection: contractAddress,
    tokenId,
  });
  const [isPending, setIsPending] = useState(false);
  const [resetPartialLoan, { reset: resetResetPartialLoan }] =
    useResetPartialLoanMutation();
  const { data: loans } = useGetLoansQuery(
    {
      skip: 0,
      take: 1,
      sortQuery: "loan.updatedAt:DESC",
      status: LoanStatus.Active,
      assetId: asset !== null ? asset.id : "",
    },
    {
      skip: !authSignature || !asset || !asset.id || asset.status !== AssetStatus.Locked,
    }
  );
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(
      state,
      rentalRequest?.payCurrency || rental?.request.payCurrency || ""
    )
  );

  const activeLoan = useMemo(() => {
    return loans?.find((loan: Loan) => loan.status === LoanStatus.Active);
  }, [loans]);

  const isOwner = useMemo(() => {
    return address?.toLowerCase() === asset?.owner?.address?.toLowerCase();
  }, [asset, address]);

  const openMoreDropDown = (event: React.MouseEvent<HTMLButtonElement>) => {
    setFlagMoreDropDown(event.currentTarget);
  };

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

  const resetStatus = async () => {
    if (!activeLoan) {
      return;
    }
    try {
      setIsPending(true);
      const result: any = await resetPartialLoan(activeLoan.id);
      if (result?.error) {
        if (result?.error?.status === 403) {
          dispatch(
            addAlert({
              message:
                "Failed to cancel a listing because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(addAlert({ message: result?.error?.data.message, severity: "error" }));
        }
      } else {
        resetResetPartialLoan();
        dispatch(addAlert({ message: "Locked has been cancelled." }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
    }
  };

  const isTablet = useMediaQuery("(min-width:576px)");

  const dailyCost = () => {
    if (rentalRequest) {
      return rentalRequest.payAmount;
    }

    if (rental) {
      return (
        (parseFloat(rental.request.payAmount) * 86400) / rental.request.rentalDuration
      );
    }

    return 0;
  };
  const previewNotAvailable =
    themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight;
  const statusText = useMemo(() => {
    if (!asset) {
      return "Unlisted";
    }
    if (rental) {
      if (asset.owner.address?.toLowerCase() === address?.toLowerCase()) {
        return "Rent In";
      } else {
        return "Rent Out";
      }
    }
    if (rentalRequest) {
      return "Rentable";
    }
    if (listing) {
      return "Listed";
    }
    if (activeLoan) {
      return "Escrow";
    }
    return "Unlisted";
  }, [asset, rentalRequest, rental, listing, activeLoan]);

  const chipColor = useMemo(() => {
    if (!asset) return;
    if (rental) {
      return "dark";
    }
    if (rentalRequest) {
      return "blue";
    }
    switch (asset.status) {
      case AssetStatus.New:
      case AssetStatus.Ready:
        return "grey";
      case AssetStatus.Listed:
        if (listing) {
          return "blue";
        } else {
          return "grey";
        }
      case AssetStatus.Locked:
        return "dark";
      default:
        return;
    }
  }, [asset, rentalRequest, rental]);

  return (
    <Container sx={sx} className={style["assetRow"]}>
      {/* <HeaderBlurryImage url={asset?.imageUrl} height={"355px"} /> */}
      {asset ? (
        <Grid container columnSpacing={10} sx={{ alignItems: "center" }}>
          <Grid item xs={12} md={6}>
            <Box className={style["imgContainer"]}>
              {asset.mediaType === CollectibleMediaType.Video && asset.videoUrl && (
                <video controls autoPlay loop>
                  <source src={asset.videoUrl} />
                </video>
              )}
              {asset.mediaType === CollectibleMediaType.Gif && asset.gifUrl && (
                <img
                  src={asset.gifUrl || previewNotAvailable}
                  onError={({ currentTarget }) => {
                    currentTarget.onerror = null;
                    currentTarget.src = previewNotAvailable;
                  }}
                  alt={asset.name || "unknown"}
                />
              )}
              {asset.mediaType === CollectibleMediaType.ThreeD &&
                (asset?.threeDUrl ? (
                  <model-viewer
                    poster={asset?.fileUrl || ""}
                    auto-rotate="true"
                    autoplay="true"
                    camera-controls="true"
                    src={asset?.threeDUrl || ""}
                    ar-status="not-presenting"
                  ></model-viewer>
                ) : (
                  <img
                    src={asset.fileUrl || previewNotAvailable}
                    onError={({ currentTarget }) => {
                      currentTarget.onerror = null;
                      currentTarget.src = previewNotAvailable;
                    }}
                    alt={asset.name || "unknown"}
                  />
                ))}
              {asset.mediaType === CollectibleMediaType.Image &&
                ((asset?.imageUrl || "").startsWith("<svg") ? (
                  <Box
                    sx={{ width: "100%" }}
                    dangerouslySetInnerHTML={{
                      __html: asset.imageUrl || previewNotAvailable,
                    }}
                    onError={({ currentTarget }) => {
                      currentTarget.onerror = null;
                      currentTarget.innerHTML = previewNotAvailable;
                    }}
                  />
                ) : (
                  <img
                    className={style["assetImg"]}
                    src={asset.imageUrl || previewNotAvailable}
                    onError={({ currentTarget }) => {
                      currentTarget.onerror = null;
                      currentTarget.src = previewNotAvailable;
                    }}
                    alt={asset.name || "unknown"}
                  />
                ))}
              {asset.mediaType === CollectibleMediaType.Audio && asset.videoUrl && (
                <Box sx={{ width: "100%", background: "#dfdada" }}>
                  <img
                    src={asset.fileUrl || previewNotAvailable}
                    onError={({ currentTarget }) => {
                      currentTarget.onerror = null;
                      currentTarget.src = previewNotAvailable;
                    }}
                    alt={asset.name || "unknown"}
                  />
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
          </Grid>
          <Grid item xs={12} md={6}>
            <Box sx={{ display: "flex", flexDirection: "column" }}>
              {collections
                ?.filter(
                  (collection) =>
                    collection.contractAddress === asset?.assetContractAddress
                )
                .map((collection, index) => (
                  <Typography
                    sx={{ color: "#374FFF", display: "flex", marginTop: "20px" }}
                    key={`${collection.contractAddress}_${index}`}
                  >
                    {collection.name}
                    {asset?.collection?.verified || collection.verified ? (
                      <img
                        src={BlueChip}
                        style={{ width: "fit-content", marginLeft: "10px" }}
                        alt="blue-chip"
                      />
                    ) : (
                      <Tooltip title="Collection is not verified. Click to request whitelist status on discord.">
                        <a
                          href="https://discord.com/channels/898926223969886250/1006570460995125368"
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ReportProblemIcon sx={{ ml: "10px" }} />
                        </a>
                      </Tooltip>
                    )}
                  </Typography>
                ))}
              <Box sx={{ display: "flex", my: "20px", alignItems: "center" }}>
                <Box>
                  <h1 style={{ margin: "0", fontSize: isTablet ? "2rem" : "1.5rem" }}>
                    {asset.name}
                  </h1>
                </Box>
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
                  <MoreHorizOutlinedIcon />
                </IconButton>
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
              </Box>
            </Box>
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "flex-start",
                alignItems: "center",
                minWidth: "50%",
                pb: "1em",
              }}
            >
              <Chip
                label={statusText || "Unlisted"}
                className={`nft-status ${chipColor}`}
              />
              <Typography component="span" sx={{ mx: "10px" }}>
                <div
                  style={{
                    background: "black",
                    width: "5px",
                    height: "5px",
                    borderRadius: "50%",
                  }}
                >
                  {" "}
                </div>
              </Typography>
              <Chip label={recapitalize(asset.mediaType) || "Art"} className="light" />
              {isOwner &&
                asset?.status === AssetStatus.Locked &&
                activeLoan &&
                activeLoan?.contractLoanId == null &&
                (isPending ? (
                  <Button variant="contained" disabled>
                    <CircularProgress />
                  </Button>
                ) : (
                  <Button
                    sx={{ ml: "20px", py: "10px", px: "15px" }}
                    variant="contained"
                    onClick={() => resetStatus()}
                  >
                    Unlock Asset
                  </Button>
                ))}
            </Box>
            <Box sx={{ display: "flex", flexDirection: "row" }}>
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: "30px",
                  width: "100%",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    padding: "1.5em",
                    flexDirection: "row",
                    justifyContent: "flex-start",
                    alignItems: "center",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "row",
                      justifyContent: "flex-start",
                      alignItems: "center",
                      flex: "0 0 50%",
                      marginRight: "20px",
                    }}
                  >
                    <AssetOwnerTag
                      asset={asset}
                      owner={
                        rental &&
                        (new Date(rental.expireAt) > new Date()
                          ? rental.borrower
                          : rental.lender)
                      }
                    />
                  </Box>
                  {!rental && rentalRequest && (
                    <Box>
                      <Typography sx={{ color: "#8991A2;", fontSize: "0.875rem" }}>
                        Daily cost to rent
                      </Typography>
                      <Typography sx={{ fontSize: "1rem" }}>
                        <Tooltip title={currency?.name || ""}>
                          <img
                            src={currency?.icon}
                            alt={currency?.name}
                            style={{
                              marginRight: "5px",
                              height: "22px",
                              width: "22px",
                              transform: "translateY(3px)",
                            }}
                          />
                        </Tooltip>
                        <Tooltip
                          title={formatCurrency(
                            Number(
                              ethers.utils
                                .formatUnits(
                                  Number(dailyCost()).toLocaleString("fullwide", {
                                    useGrouping: false,
                                  }),
                                  currency.decimals
                                )
                                .toString()
                            ) * currency?.lastPrice,
                            2
                          )}
                        >
                          <span>
                            {parseFloat(
                              Number(
                                ethers.utils
                                  .formatUnits(
                                    Number(dailyCost()).toLocaleString("fullwide", {
                                      useGrouping: false,
                                    }),
                                    currency.decimals
                                  )
                                  .toString()
                              ).toFixed(5)
                            )}
                          </span>
                        </Tooltip>
                      </Typography>
                    </Box>
                  )}
                  {rental && (
                    <Box>
                      <Typography sx={{ color: "#8991A2;", fontSize: "0.875rem" }}>
                        Rental Wallet
                      </Typography>
                      <Typography sx={{ fontSize: "1rem" }}>
                        <a href={`/rental-wallet/${rental.rentalWallet}`}>
                          <Box>{addressEllipsis(rental.rentalWallet)} </Box>
                        </a>
                      </Typography>
                    </Box>
                  )}
                  {!rental && !rentalRequest && <QuickStatus listing={listing} />}
                </Box>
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
              </Box>
            </Box>
            {(isOwner || !rentalRequest || rental) && (
              <div style={{ marginTop: "2rem" }}>
                <StatusInfo
                  asset={asset}
                  listing={listing}
                  loan={activeLoan}
                  rentalRequest={rentalRequest}
                  rental={rental}
                />
              </div>
            )}
            {authSignature && !isOwner && rentalRequest && (
              <RentalOfferForm
                asset={asset}
                rentalRequest={rentalRequest}
                activeRentaloffer={rentalOffers?.find(
                  (offer) =>
                    offer.borrower.address?.toLowerCase() === address?.toLowerCase()
                )}
              />
            )}
            {rental && <RentalForm asset={asset} rental={rental} />}
          </Grid>
        </Grid>
      ) : (
        <Skeleton variant="rectangular"></Skeleton>
      )}
    </Container>
  );
};

export default AssetDetails;
