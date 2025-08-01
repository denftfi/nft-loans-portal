/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { BigNumber } from "ethers";
import { useNavigate } from "react-router-dom";
import { PaperTableCell, PaperTableRow } from "@fantohm/shared-ui-themes";
import {
  prettifySeconds,
  loadErc20Balance,
  selectErc20BalanceByAddress,
  useWeb3Context,
  selectErc20AllowanceByAddress,
  checkErc20Allowance,
  getLendingAddressConfig,
  loadPlatformFee,
} from "@fantohm/shared-web3";
import { useDispatch, useSelector } from "react-redux";
import { formatCurrency } from "@fantohm/shared-helpers";
import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  Dialog,
  Tooltip,
  Typography,
  CircularProgress,
  Avatar,
  Popover,
} from "@mui/material";
import { CancelOutlined } from "@mui/icons-material";
import { Asset, COffer } from "../../types/backend-types";
import { AppDispatch, RootState } from "../../store";
import { selectCurrencyById } from "../../store/selectors/currency-selectors";
import { COffersListFields } from "./coffers-list";
import SimpleProfile from "../simple-profile/simple-profile";
import AcceptOfferForm from "../accept-offer-form/accept-offer-form";
import { desiredNetworkId } from "../../constants/network";
import { addAlert } from "../../store/reducers/app-slice";
import { useDeleteCOfferMutation, useGetCollectionsQuery } from "../../api/backend-api";
import { useTermDetails } from "../../hooks/use-term-details";
import MakeCOffer from "../make-coffer/make-coffer";
import ManageFund from "../managefund/managefund";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";
import { getBigNumberAmount, getTokenIdFromAddress } from "../../helpers/erc20Currency";
import style from "./coffers-list.module.scss";

export type COfferListItemProps = {
  coffer: COffer;
  fields?: COffersListFields[];
  isLender?: boolean;
  asset?: Asset;
};

export const COfferListItem = ({
  asset,
  coffer,
  fields,
  isLender,
}: COfferListItemProps): JSX.Element => {
  const { address, provider } = useWeb3Context();
  const dispatch: AppDispatch = useDispatch();
  const navigate = useNavigate();
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const { data: collections } = useGetCollectionsQuery({
    contractAddress: coffer.collection,
  });
  const [deleteCOffer] = useDeleteCOfferMutation();
  const { repaymentTotal } = useTermDetails(coffer.term);

  const cofferAmount = getBigNumberAmount(
    coffer.term.currencyAddress,
    coffer.term.amount
  );

  const [dialogMode, setDialogMode] = useState(0);
  const [fundOpen, setFundOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [anchorElMenu, setAnchorElMenu] = useState<HTMLButtonElement | null>(null);

  const showElMenu = (event: React.MouseEvent<HTMLButtonElement>) =>
    setAnchorElMenu(event.currentTarget);

  const closeElMenu = () => setAnchorElMenu(null);

  // currency info
  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, getTokenIdFromAddress(coffer.term.currencyAddress))
  );

  const currencyBalance = useSelector((state: RootState) =>
    selectErc20BalanceByAddress(state, {
      walletAddress: coffer.lender.address,
      currencyAddress: currency?.currentAddress || "",
    })
  );

  const erc20Allowance = useSelector((state: RootState) =>
    selectErc20AllowanceByAddress(state, {
      walletAddress: coffer.lender.address,
      erc20TokenAddress: currency?.currentAddress || "",
    })
  );

  useEffect(() => {
    if (provider && currency && !erc20Allowance) {
      dispatch(
        checkErc20Allowance({
          networkId: desiredNetworkId,
          provider,
          walletAddress: coffer.lender.address,
          assetAddress: currency.currentAddress,
          lendingContractAddress:
            getLendingAddressConfig(desiredNetworkId).currentVersion,
        })
      );
    }
  }, [provider, currency, erc20Allowance]);

  useEffect(() => {
    if (!currency) return;
    dispatch(
      loadErc20Balance({
        networkId: desiredNetworkId,
        address: coffer.lender.address,
        currencyAddress: currency.currentAddress,
      })
    );
  }, [currency]);

  const getFieldData = (field: COffersListFields): JSX.Element | string => {
    switch (field) {
      case COffersListFields.OFFERED_BY:
        return <SimpleProfile address={coffer.lender.address} />;
      case COffersListFields.OFFER_VALUE:
        return (
          <Box className="flex ai-c">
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
            <Tooltip title={`~ ${formatCurrency(coffer.term.usdPrice || 0, 2)}`}>
              <span>
                {coffer.term.amount} {currency?.symbol || ""}
              </span>
            </Tooltip>
          </Box>
        );
      case COffersListFields.REPAYMENT:
        return (
          <Box className="flex ai-c">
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
            <Tooltip
              title={`~${formatCurrency(repaymentTotal * currency?.lastPrice, 2)}`}
            >
              <span>
                {repaymentTotal.toFixed(4)} {currency.symbol}
              </span>
            </Tooltip>
          </Box>
        );
      case COffersListFields.APR:
        return `${coffer.term.apr}%`;
      case COffersListFields.DURATION:
        return prettifySeconds(coffer.term.duration * 86400, "day");
      case COffersListFields.EXPIRE:
        // eslint-disable-next-line no-case-declarations
        const delta = Math.floor(
          (Date.parse(coffer.term.expirationAt) - Date.now()) / 1000
        );
        return `${delta > 0 ? "in " : ""}${prettifySeconds(Math.abs(delta))}${
          delta > 0 ? "" : " ago"
        }`;
      case COffersListFields.TIME:
        return (
          prettifySeconds((new Date().getTime() - Date.parse(coffer.createdAt!)) / 1000) +
          " ago"
        );
      case COffersListFields.LENDER_ADDRESS:
        return "You";
      case COffersListFields.BORROWER_ADDRESS:
        return "N/A";
      case COffersListFields.ASSET:
        return (
          <Avatar
            src={
              (collections || []).length > 0
                ? collections![0].imageUrl
                : themeType === "dark"
                ? previewNotAvailableDark
                : previewNotAvailableLight
            }
            sx={{ ml: "1rem" }}
          />
        );
      case COffersListFields.NAME:
        return (collections || []).length > 0 ? collections![0].name : "N/A";
      default:
        return "?";
    }
  };

  const handleCloseFund = () => setFundOpen(false);

  const handleViewAll = (collection: string) =>
    navigate(`/lend?collection=${collection?.toLowerCase()}`);

  const handleCancel = async () => {
    setIsPending(true);

    try {
      const result: any = await deleteCOffer(coffer);
      if (result?.error) {
        if (result?.error?.status === 403) {
          dispatch(
            addAlert({
              message: "Failed to delete a collection offer",
              severity: "error",
            })
          );
        } else {
          dispatch(addAlert({ message: result?.error?.data.message, severity: "error" }));
        }
      } else dispatch(addAlert({ message: "Collection offer cancelled successfully" }));
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
      setDialogMode(0);
    }
  };

  // when a user connects their wallet login to the backend api
  useEffect(() => {
    if (provider && address && currency && currency?.currentAddress) {
      dispatch(
        loadPlatformFee({
          networkId: desiredNetworkId,
          address,
          currencyAddress: currency?.currentAddress,
        })
      );
    }
  }, [provider, address, currency?.currentAddress]);

  const { platformFees } = useSelector((state: RootState) => state.wallet);

  const platformFeeAmtGwei: BigNumber = useMemo(() => {
    if (!platformFees[currency?.currentAddress]) return BigNumber.from(0);
    return BigNumber.from(platformFees[currency?.currentAddress])
      .mul(cofferAmount)
      .div(10000);
  }, [currency?.currentAddress, platformFees, cofferAmount]);

  const insufficient = useMemo(() => {
    if (!currencyBalance || !erc20Allowance) return false;
    return (
      cofferAmount.add(platformFeeAmtGwei).gt(currencyBalance) ||
      cofferAmount.add(platformFeeAmtGwei).gt(erc20Allowance)
    );
  }, [cofferAmount, currencyBalance, erc20Allowance, platformFeeAmtGwei]);

  return (
    <>
      <PaperTableRow className={style["row"]}>
        {fields?.map((field: COffersListFields, index: number) => (
          <PaperTableCell key={`offer-list-row-${index}`} className={style["offerElem"]}>
            <Box className={`flex fr ai-c ${index === fields.length - 1 && "fj-fe"}`}>
              {getFieldData(field)}
            </Box>
          </PaperTableCell>
        ))}
        <PaperTableCell sx={{ fontSize: "1rem", mr: "20px" }}>
          {isLender ? (
            insufficient ? (
              <Tooltip
                title={`Your ${currency?.symbol} allowance is insufficient for this collection offer`}
              >
                <Button
                  variant="contained"
                  sx={{
                    height: "30px",
                    px: "15px",
                    mr: "5px",
                    fontSize: "14px",
                    background: "#A33937",
                  }}
                  onClick={showElMenu}
                >
                  Manage
                </Button>
              </Tooltip>
            ) : (
              <Button
                variant="contained"
                sx={{
                  height: "30px",
                  px: "15px",
                  mr: "5px",
                  fontSize: "14px",
                }}
                onClick={showElMenu}
              >
                Manage
              </Button>
            )
          ) : Date.parse(coffer.term.expirationAt) <= new Date().getTime() ? (
            <Button
              variant="contained"
              sx={{ height: "30px", width: "70px", fontSize: "14px" }}
              disabled
            >
              Expired
            </Button>
          ) : asset?.owner.address.toLowerCase() !==
              coffer.lender.address.toLowerCase() &&
            asset?.owner.address.toLowerCase() === address.toLowerCase() ? (
            <Button
              variant="contained"
              sx={{ height: "30px", width: "70px", fontSize: "14px" }}
              disabled={!isLender && insufficient}
              onClick={() => setDialogMode(1)}
            >
              Accept
            </Button>
          ) : (
            <Typography sx={{ width: "70px" }} />
          )}
          <Popover
            open={Boolean(anchorElMenu)}
            anchorEl={anchorElMenu}
            onClose={closeElMenu}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "left",
            }}
            disableScrollLock={true}
          >
            <Box className="flex fc">
              <Button
                sx={{ height: "40px", p: "5px" }}
                onClick={() => {
                  setFundOpen(true);
                  setAnchorElMenu(null);
                }}
              >
                Manage allowance
              </Button>
              <Button
                sx={{ height: "40px", p: "5px" }}
                onClick={() => {
                  setDialogMode(2);
                  setAnchorElMenu(null);
                }}
              >
                Edit offer
              </Button>
              <Button
                sx={{ height: "40px", p: "5px", color: "#dd2426" }}
                onClick={() => {
                  setDialogMode(3);
                  setAnchorElMenu(null);
                }}
              >
                Cancel offer
              </Button>
            </Box>
          </Popover>
        </PaperTableCell>
        {!isLender && insufficient && (
          <Box
            className={`${style["overlay"]} flex fr ai-c fj-c`}
            sx={{ color: "white" }}
          >
            <CancelOutlined />
            &nbsp; This lender currently does not have sufficient funds for this offer
          </Box>
        )}
      </PaperTableRow>
      {asset && (
        <Dialog
          onClose={() => setDialogMode(0)}
          open={dialogMode === 1}
          sx={{ padding: "1.5em" }}
          fullWidth
          className={style["dialogContainer"]}
        >
          <Box className="flex fr fj-c">
            <h1 style={{ margin: "0 0 0.5em 0" }}>Accept offer</h1>
          </Box>
          <Box className="flex fr fj-fe" sx={{ position: "absolute", right: "16px" }}>
            <IconButton onClick={() => setDialogMode(0)}>
              <CancelOutlined />
            </IconButton>
          </Box>
          <Box
            className={`flex fc ${style["body"]}`}
            sx={{ borderTop: "1px solid #aaaaaa", paddingTop: "1em" }}
          >
            <AcceptOfferForm
              onClose={() => setDialogMode(0)}
              asset={asset}
              coffer={coffer}
            />
          </Box>
        </Dialog>
      )}
      <ManageFund open={fundOpen} onClose={handleCloseFund} />
      {dialogMode === 2 && (collections || []).length > 0 && (
        <MakeCOffer
          collection={collections![0]}
          onClose={() => setDialogMode(0)}
          handleViewAll={handleViewAll}
          coffer={coffer}
          onDone={() => setDialogMode(0)}
        />
      )}
      <Dialog
        onClose={() => setDialogMode(0)}
        open={dialogMode === 3}
        sx={{ padding: "1.5em" }}
        fullWidth
        className={style["dialogContainer"]}
      >
        <Box className="flex fr fj-c">
          <h1 style={{ margin: "0 0 0.5em 0" }}>Cancel offer</h1>
        </Box>
        <Box className="flex fr fj-fe" sx={{ position: "absolute", right: "16px" }}>
          <IconButton onClick={() => setDialogMode(0)}>
            <CancelOutlined />
          </IconButton>
        </Box>
        <Box
          className={`flex fc ${style["body"]}`}
          sx={{ borderTop: "1px solid #aaaaaa", paddingTop: "1em" }}
        >
          <Typography sx={{ textAlign: "center", my: "2em" }}>
            Are you sure you want to cancel this offer?
            <br />
            This action can't be undone
          </Typography>
          {isPending ? (
            <Button variant="contained" disabled>
              <CircularProgress size={"1.75em"} />
            </Button>
          ) : (
            <Button variant="contained" onClick={handleCancel} sx={{ my: "1em" }}>
              Continue
            </Button>
          )}
          <Button onClick={() => setDialogMode(0)}>Cancel</Button>
        </Box>
      </Dialog>
    </>
  );
};
