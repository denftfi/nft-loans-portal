import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  IconButton,
  Paper,
  Tooltip,
  Typography,
} from "@mui/material";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import { PaperTableCell, PaperTableRow } from "@fantohm/shared-ui-themes";
import { addressEllipsis, formatCurrency } from "@fantohm/shared-helpers";
import { RentalRequest, RentalStatus } from "../../types/backend-types";
import {
  useDeleteRentalRequestMutation,
  useCreateRentalMutation,
  getRentalRequest,
} from "../../api/backend-api";
import { useDispatch, useSelector } from "react-redux";
import store, { RootState } from "../../store";
import {
  useWeb3Context,
  getLiqdRentalVaultAddress,
  liqdRentalVault,
} from "@fantohm/shared-web3";
import style from "./offers-list.module.scss";
import SimpleProfile from "../simple-profile/simple-profile";
import { desiredNetworkId } from "../../constants/network";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import { addAlert } from "../../store/reducers/app-slice";
import RemoveOfferConfirmDialog from "../remove-offer-confirm-modal/remove-offer-confirm-dialog";
import { RentalOffersListFields } from "./rental-offer-list";
import { ethers } from "ethers";
import { contractCreateRental } from "../../store/reducers/rental-slice";
import ArrowUpRight from "../../../assets/icons/arrow-right-up.svg";
import WhiteArrowUpRight from "../../../assets/images/arrow-top-right-white.png";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";

export type RentalOfferListItemProps = {
  offer: RentalRequest;
  fields?: RentalOffersListFields[];
};

type AppDispatch = typeof store.dispatch;

const oneMin = 60;
const oneHour = 60 * oneMin;
const oneDay = 24 * oneHour;
const oneWeek = oneDay * 7;
const oneMonth = oneDay * 30;

export const RentalOfferListItem = ({
  offer,
  fields,
}: RentalOfferListItemProps): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const [isPending, setIsPending] = useState(false);
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const { loanCreationStatus } = useSelector((state: RootState) => state.loans);
  const { address, chainId, provider } = useWeb3Context();
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, offer.payCurrency)
  );
  const isLender = offer.lender.address?.toLowerCase() === address?.toLowerCase();
  const isBorrower = offer.borrower.address?.toLowerCase() === address?.toLowerCase();

  // create loan backend api call
  const [isAcceptPending, setIsAcceptPending] = useState(false);
  const [createRental, { isLoading: isCreatingRental }] = useCreateRentalMutation();
  const [deleteOffer, { isLoading: isDeletingOffer }] = useDeleteRentalRequestMutation();

  const liqdRentalVaultAddress =
    getLiqdRentalVaultAddress(desiredNetworkId).currentVersion;
  const [platformFee, setPlatformFee] = useState(0);

  // nft permission status updates from state
  const { requestPermStatus } = useSelector((state: RootState) => state.wallet);

  // update offer dialog
  const [makeOfferDialogOpen, setMakeOfferDialogOpen] = useState(false);
  const [removeOfferConfirmDialogOpen, setRemoveOfferConfirmDialogOpen] = useState(false);

  useEffect(() => {
    if (
      isCreatingRental ||
      isDeletingOffer ||
      requestPermStatus === "loading" ||
      loanCreationStatus === "loading"
    ) {
      setIsPending(true);
    } else {
      setIsPending(false);
    }
  }, [isCreatingRental, isDeletingOffer, requestPermStatus, loanCreationStatus]);

  useEffect(() => {
    if (provider && currency && currency.currentAddress) {
      const usdbLendingContract = new ethers.Contract(
        liqdRentalVaultAddress,
        liqdRentalVault,
        provider
      );

      usdbLendingContract["platformFeeByCurrency"](currency.currentAddress).then(
        (platformFee: number) => {
          setPlatformFee(platformFee);
        }
      );
    }
  }, [provider]);

  const getDuration = (duration: number) => {
    if (duration % oneMonth === 0) {
      return `${duration / oneMonth} months`;
    }
    if (duration % oneWeek === 0) {
      return `${duration / oneWeek} weeks`;
    }
    return `${duration / oneDay} days`;
  };

  const payAmount = parseFloat(offer.payAmount) / Math.pow(10, currency.decimals || 0);

  const getFieldData = (field: RentalOffersListFields): JSX.Element | string => {
    switch (field) {
      case RentalOffersListFields.ASSET:
        return (
          <Avatar
            src={
              offer.asset?.imageUrl ||
              offer.asset?.gifUrl ||
              offer.asset?.threeDUrl ||
              (themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight)
            }
          />
        );
      case RentalOffersListFields.NAME:
        return (
          <Link
            to={`/asset/${offer.asset?.assetContractAddress}/${offer.asset?.tokenId}`}
          >
            {offer.asset?.name || ""}
          </Link>
        );
      case RentalOffersListFields.OFFERED_BY:
        return <SimpleProfile address={offer.borrower.address} />;
      case RentalOffersListFields.OFFER_VALUE:
        return (
          <Box sx={{ display: "flex" }}>
            <Tooltip title={currency?.name || ""}>
              <img
                src={currency?.icon || ""}
                alt={currency?.symbol || ""}
                style={{
                  height: "20px",
                  width: "20px",
                  marginRight: "5px",
                  marginBottom: "4px",
                }}
              />
            </Tooltip>
            <Tooltip title={`~ $${offer.payAmountUSD}`}>
              <span>{payAmount.toFixed(3)} </span>
            </Tooltip>
          </Box>
        );
      case RentalOffersListFields.DURATION: {
        return getDuration(offer.rentalDuration);
      }
      case RentalOffersListFields.EXPIRATION: {
        const duration =
          (new Date(offer.expireAt).getTime() - new Date().getTime()) / 1000;
        if (duration <= 0) {
          return `expired`;
        }

        if (duration >= oneMonth) {
          return `${Math.round(duration / oneMonth)} months`;
        }
        if (duration >= oneWeek) {
          return `${Math.round(duration / oneWeek)} weeks`;
        }
        if (duration >= oneDay) {
          return `${Math.round(duration / oneDay)} days`;
        }
        if (duration >= oneHour) {
          return `${Math.round(duration / oneHour)} hours`;
        }
        if (duration >= oneMin) {
          return `${Math.round(duration / oneMin)} minutes`;
        }
        return `${duration} seconds`;
      }
      case RentalOffersListFields.OFFER_MADE: {
        const duration =
          (new Date().getTime() - new Date(offer.rentalCreatedAt).getTime()) / 1000;
        if (duration <= 0) {
          return `just now`;
        }

        if (duration >= oneMonth) {
          return `${Math.round(duration / oneMonth)} months ago`;
        }
        if (duration >= oneWeek) {
          return `${Math.round(duration / oneWeek)} weeks ago`;
        }
        if (duration >= oneDay) {
          return `${Math.round(duration / oneDay)} days ago`;
        }
        if (duration >= oneHour) {
          return `${Math.round(duration / oneHour)} hours ago`;
        }
        if (duration >= oneMin) {
          return `${Math.round(duration / oneMin)} minutes ago`;
        }
        return `${Math.round(duration)} seconds ago`;
      }
      case RentalOffersListFields.LENDER_ADDRESS: {
        return (
          <a href={`https://etherscan.io/address/${offer.lender.address}`}>
            {isLender ? (
              "You"
            ) : (
              <Box>
                {addressEllipsis(offer.lender.address)}{" "}
                <img
                  src={themeType === "light" ? ArrowUpRight : WhiteArrowUpRight}
                  alt="arrow pointing up and to the right"
                  style={{ height: "16px", width: "16px" }}
                />
              </Box>
            )}
          </a>
        );
      }
      case RentalOffersListFields.BORROWER_ADDRESS: {
        return (
          <a href={`https://etherscan.io/address/${offer.borrower.address}`}>
            {isBorrower ? (
              "You"
            ) : (
              <Box>
                {addressEllipsis(offer.borrower.address)}{" "}
                <img
                  src={themeType === "light" ? ArrowUpRight : WhiteArrowUpRight}
                  alt="arrow pointing up and to the right"
                  style={{ height: "16px", width: "16px" }}
                />
              </Box>
            )}
          </a>
        );
      }
      default:
        return "?";
    }
  };

  const handleDeleteOffer = useCallback(async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result: any = await deleteOffer(offer);
      if (result?.error) {
        if (result?.error?.status === 403) {
          dispatch(
            addAlert({
              message: `Failed to ${
                isLender ? "reject" : "remove"
              } an offer because your signature is expired or invalid.`,
              severity: "error",
            })
          );
        } else {
          dispatch(addAlert({ message: result?.error?.data.message, severity: "error" }));
        }
      } else {
        dispatch(addAlert({ message: `Offer ${isLender ? "rejected" : "removed"}` }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      window.location.reload();
    }
  }, [offer.id]);

  const onAcceptOffer = async () => {
    if (!provider || !chainId) return;

    let validOffer = true;
    try {
      const request = await getRentalRequest(offer.id);
      if (request.deletedAt) {
        validOffer = false;
      }
    } catch (e) {
      validOffer = false;
    }
    if (!validOffer) {
      dispatch(
        addAlert({
          message:
            "Rental offer expired, please refresh the page and check offers again.",
          severity: "error",
        })
      );
      return;
    }

    try {
      setIsAcceptPending(true);
      const rental = {
        id: "",
        borrower: offer.borrower,
        lender: offer.lender,
        request: offer,
        collection: offer.collection,
        tokenId: offer.tokenId,
        status: RentalStatus.Inrent,
        contractRentalId: "",
        rentalWallet: "",
        expireAt: offer.expireAt,
      };
      const result = await dispatch(
        contractCreateRental({
          rental,
          provider,
          networkId: desiredNetworkId,
        })
      ).unwrap();

      if (result) {
        if (result?.response) {
          if (result?.response?.status === 403) {
            dispatch(
              addAlert({
                message:
                  "Failed to list this asset as rental because your signature is expired or invalid.",
                severity: "error",
              })
            );
          } else {
            dispatch(
              addAlert({ message: result?.response?.data.message, severity: "error" })
            );
          }
        } else {
          rental.contractRentalId = result.toString();
          await createRental(rental);
          dispatch(addAlert({ message: "Rental Offer Successfully Accepted." }));
        }
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsAcceptPending(false);
      setMakeOfferDialogOpen(false);
      window.location.reload();
    }
    return;
  };

  return (
    <>
      <RemoveOfferConfirmDialog
        reject={isLender}
        open={removeOfferConfirmDialogOpen}
        setOpen={setRemoveOfferConfirmDialogOpen}
        onRemove={handleDeleteOffer}
      />
      <PaperTableRow className={style["row"]}>
        {fields?.map((field: RentalOffersListFields, index: number) => (
          <PaperTableCell key={`offer-list-row-${index}`} className={style["offerElem"]}>
            <Box className="flex fr ai-c" style={{ justifyContent: "center" }}>
              {getFieldData(field)}
            </Box>
          </PaperTableCell>
        ))}
        <PaperTableCell
          sx={{
            display: "flex",
            fontSize: "1rem",
            alignItems: "middle",
            marginRight: "20px",
          }}
        >
          <Box className="flex fr ai-c">
            {new Date(offer.expireAt).getTime() < new Date().getTime() && (
              <Chip
                label={"Expired"}
                sx={{
                  fontSize: "0.875em",
                  backgroundColor: "#374FFF",
                  color: "#fff",
                }}
              ></Chip>
            )}
            {isLender &&
              (isPending && !isDeletingOffer ? (
                <Button variant="outlined" className="offer slim">
                  <CircularProgress />
                </Button>
              ) : (
                <Box sx={{ display: "flex" }}>
                  {new Date(offer.expireAt).getTime() > new Date().getTime() && (
                    <Button
                      variant="contained"
                      sx={{ my: "10px", mr: "10px", width: "100px" }}
                      className="offer slim"
                      onClick={() => {
                        setMakeOfferDialogOpen(true);
                      }}
                    >
                      Accept
                    </Button>
                  )}
                </Box>
              ))}
            {(isLender || isBorrower) &&
              new Date(offer.expireAt).getTime() > new Date().getTime() && (
                <Box sx={{ display: "flex" }}>
                  <Button
                    variant="outlined"
                    className="offer slim"
                    sx={{ my: "10px", width: "100px" }}
                    onClick={() => {
                      setRemoveOfferConfirmDialogOpen(true);
                    }}
                  >
                    {isLender ? "Reject" : "Remove"}
                  </Button>
                </Box>
              )}
          </Box>
        </PaperTableCell>
      </PaperTableRow>
      <Dialog
        onClose={() => {
          setMakeOfferDialogOpen(false);
        }}
        open={makeOfferDialogOpen}
        sx={{ padding: "1.5em" }}
        fullWidth
        className={style["dialogContainer"]}
      >
        <Box className="flex fr fj-c">
          <h1 style={{ margin: "0 0 0.5em 0" }}>Offer details</h1>
        </Box>
        <Box
          className={`flex fr fj-fe ${style["header"]}`}
          sx={{ position: "absolute", right: "16px" }}
        >
          <IconButton
            onClick={() => {
              setMakeOfferDialogOpen(false);
            }}
          >
            <CancelOutlinedIcon />
          </IconButton>
        </Box>
        <Box
          className={`flex fc ${style["body"]}`}
          sx={{
            borderTop: "1px solid #aaaaaa",
            paddingTop: "1em",
            paddingLeft: "2em",
            paddingRight: "2em",
          }}
        >
          <Paper elevation={0} variant="outlined">
            <Typography
              sx={{
                paddingBottom: "0.5em",
              }}
            >
              You are about to offer
            </Typography>
            <Box className={`flex fr ${style["termRow"]}`}>
              <AccessTimeIcon htmlColor="grey" />
              &nbsp;
              {getDuration(offer.rentalDuration)}
              &nbsp;&nbsp;
              <Typography sx={{ color: "#aaaaaa" }}>(Duration)</Typography>
            </Box>
            <Box className={`flex fr ${style["termRow"]}`}>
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
              &nbsp;
              {(payAmount * (10000 - platformFee)) / 10000}
              &nbsp;&nbsp;
              <Typography sx={{ color: "#aaaaaa", whiteSpace: "nowrap" }}>
                (Rental fee)
              </Typography>
              <Typography className={style["amountField"]}>
                ~
                {formatCurrency(
                  Number((payAmount * (10000 - platformFee)) / 10000) *
                    currency?.lastPrice,
                  2
                )}
              </Typography>
            </Box>
            <Box className={`flex fr ${style["termRow"]}`}>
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
              &nbsp;
              {(payAmount * platformFee) / 10000}
              &nbsp;&nbsp;
              <Typography sx={{ color: "#aaaaaa", whiteSpace: "nowrap" }}>
                (Platform fee)
              </Typography>
              <Typography className={style["amountField"]}>
                ~
                {formatCurrency(
                  Number((payAmount * platformFee) / 10000) * currency?.lastPrice,
                  2
                )}
              </Typography>
            </Box>
            <Typography
              sx={{
                borderTop: "1px solid #aaaaaa",
                marginTop: "1em",
                paddingTop: "1em",
                paddingBottom: "0.5em",
              }}
            >
              Total
            </Typography>
            <Box className={`flex fr ${style["termRow"]}`}>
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
              &nbsp;
              {payAmount}
              &nbsp;&nbsp;
              <Typography className={style["amountField"]}>
                ~{formatCurrency(Number(payAmount) * currency?.lastPrice, 2)}
              </Typography>
            </Box>
          </Paper>
          <Button
            onClick={onAcceptOffer}
            variant="contained"
            style={{ marginTop: "2rem" }}
            disabled={isAcceptPending}
          >
            {isAcceptPending ? (
              <CircularProgress size={"1.75em"} sx={{ mb: "0 !important" }} />
            ) : (
              "Accept Offer"
            )}
          </Button>
          <Button
            onClick={() => {
              setMakeOfferDialogOpen(false);
            }}
            variant="text"
          >
            Cancel
          </Button>
        </Box>
      </Dialog>
    </>
  );
};
