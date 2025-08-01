import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  MenuItem,
  Paper,
  Select,
  SelectChangeEvent,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import {
  Asset,
  AssetType,
  CreateRentalRequest,
  RentalRequest,
  RentalRequestType,
} from "../../../types/backend-types";
import style from "./rental-offer-form.module.scss";
import { BaseSyntheticEvent, useCallback, useEffect, useMemo, useState } from "react";
import { formatCurrency } from "@fantohm/shared-helpers";
import { ethers } from "ethers";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../../store";
import { selectCurrencyByAddress } from "../../../store/selectors/currency-selectors";
import { DialogState } from "../../list-as-collateral/list-as-collateral";
import {
  checkErc20Allowance,
  erc165Abi,
  ercType,
  getLiqdRentalVaultAddress,
  liqdRentalVault,
  loadErc20Balance,
  requestErc20Allowance,
  selectErc20AllowanceByAddress,
  selectErc20BalanceByAddress,
  TokenType,
  useWeb3Context,
} from "@fantohm/shared-web3";
import { desiredNetworkId } from "../../../constants/network";
import { signRentalRequestFromBorrower } from "../../../helpers/signatures";
import { addAlert } from "../../../store/reducers/app-slice";
import { createRentalRequest } from "../../../store/reducers/rental-request-slice";

export interface RentalOfferFormProps {
  asset: Asset;
  rentalRequest: RentalRequest;
  activeRentaloffer?: RentalRequest;
}

export const RentalOfferForm = ({
  asset,
  rentalRequest,
  activeRentaloffer,
}: RentalOfferFormProps): JSX.Element => {
  // currency info
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest.payCurrency)
  );
  const dispatch: AppDispatch = useDispatch();
  const [isApprovePending, setIsApprovePending] = useState(false);
  const [isCreatePending, setIsCreatePending] = useState(false);
  const { user } = useSelector((state: RootState) => state.backend);
  const { address, chainId, provider } = useWeb3Context();
  const liqdRentalVaultAddress =
    getLiqdRentalVaultAddress(desiredNetworkId).currentVersion;
  const [showConfirm, setShowConfirm] = useState(false);
  const [dialogState, setDialogState] = useState<DialogState>(DialogState.DISCLAIMER);
  const [duration, setDuration] = useState(
    activeRentaloffer ? activeRentaloffer.rentalDuration / (24 * 3600) : 7
  );
  const [durationType, setDurationType] = useState("days");
  const [platformFee, setPlatformFee] = useState(0);
  const [amount, setAmount] = useState(
    ethers.utils.formatUnits(
      (Number(rentalRequest.payAmount) * 7).toLocaleString("fullwide", {
        useGrouping: false,
      }),
      currency.decimals
    )
  );

  const payAmount = useMemo(() => {
    if (currency?.decimals) {
      const [a, b] = amount.split(".");
      const decimals = currency?.decimals || 18;
      return ethers.utils.parseUnits(a + "." + b.slice(0, decimals), currency?.decimals);
    }
    return ethers.BigNumber.from("0");
  }, [amount, currency?.decimals]);

  // select the USDB allowance provided to lending contract for this address
  const erc20Allowance = useSelector((state: RootState) =>
    selectErc20AllowanceByAddress(state, {
      walletAddress: address,
      erc20TokenAddress: currency?.currentAddress || "",
      contractAddress: liqdRentalVaultAddress,
    })
  );

  // select the USDB balance of this address
  const erc20Balance = useSelector((state: RootState) =>
    selectErc20BalanceByAddress(state, {
      walletAddress: address,
      currencyAddress: currency?.currentAddress || "",
    })
  );

  // check to see if we have an approval for the amount required for this txn
  useEffect(() => {
    if (user.address && provider && currency && !erc20Allowance) {
      dispatch(
        checkErc20Allowance({
          networkId: desiredNetworkId,
          provider,
          walletAddress: user.address,
          assetAddress: currency.currentAddress,
          lendingContractAddress: liqdRentalVaultAddress,
        })
      );
    }
  }, [user.address, provider, currency, erc20Allowance, isApprovePending]);

  useEffect(() => {
    if (!currency) return;
    dispatch(
      loadErc20Balance({
        networkId: desiredNetworkId,
        address: user.address,
        currencyAddress: currency?.currentAddress || "",
      })
    );
  }, [user.address, currency]);

  // request allowance necessary to create loan with these term
  const handleRequestAllowance = useCallback(async () => {
    if (provider && address) {
      setIsApprovePending(true);

      const approveAmounts = payAmount;

      try {
        await dispatch(
          requestErc20Allowance({
            networkId: desiredNetworkId,
            provider,
            walletAddress: address,
            assetAddress: currency?.currentAddress,
            amount: approveAmounts,
            lendingContractAddress: liqdRentalVaultAddress,
          })
        );
      } catch (e) {
        console.log(e);
      } finally {
        setIsApprovePending(false);
      }
    }
  }, [chainId, address, amount, provider, currency]);

  const handleDurationChange = (event: BaseSyntheticEvent) => {
    const re = /^[0-9\b]+$/;
    if (event.target.value === "" || re.test(event.target.value)) {
      let value = Number(event.target.value);
      if (durationType === "weeks") {
        if (value * 7 > 365) {
          value = Math.floor(365 / 7);
        }
      } else if (durationType === "months") {
        if (value * 30 > 365) {
          value = Math.floor(365 / 30);
        }
      } else {
        if (value > 365) {
          value = 365;
        }
      }
      setDuration(value);
    }
  };

  const handleDurationTypeChange = (event: SelectChangeEvent) => {
    if (!["days", "weeks", "months"].includes(event.target.value)) {
      console.warn("invalid duration type");
      return;
    }
    setDurationType(event.target.value);

    let value = Number(duration);
    if (event.target.value === "weeks") {
      if (value * 7 > 365) {
        value = Math.floor(365 / 7);
      }
    } else if (event.target.value === "months") {
      if (value * 30 > 365) {
        value = Math.floor(365 / 30);
      }
    } else {
      if (value > 365) {
        value = 365;
      }
    }
    setDuration(value);
  };

  useEffect(() => {
    let days = Number(duration);
    if (durationType === "weeks") {
      days *= 7;
    } else if (durationType === "months") {
      days *= 30;
    }

    setAmount(
      ethers.utils.formatUnits(
        (Number(rentalRequest.payAmount) * days).toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )
    );
  }, [duration, durationType]);

  const handleClose = () => {
    setShowConfirm(false);
    // resetting state displays content before the window rerenders.
    // Adding timeout so user doesn't see it.
    setTimeout(() => {
      setDialogState(DialogState.DISCLAIMER);
    }, 300);
  };

  const onAcceptTerms = () => {
    setDialogState(DialogState.TERMS);
  };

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

  const onCreateOffer = async () => {
    if (!provider || !chainId || !Number(duration)) return;

    let days = Number(duration);
    if (durationType === "weeks") {
      days *= 7;
    } else if (durationType === "months") {
      days *= 30;
    }
    const nftContract = new ethers.Contract(asset.assetContractAddress, erc165Abi);
    const tokenType = await ercType(nftContract);
    const expirationAt = new Date(Date.now() + 86400 * 1000 * 7);
    // const message =
    //   "Please sign this transaction to post your NFT as collateral. This won't incur a gas fee.";
    const term: CreateRentalRequest = {
      lender: asset.owner,
      borrower: user,
      collection: asset.assetContractAddress,
      tokenId: asset.tokenId,
      nftType:
        tokenType === TokenType.ERC721
          ? AssetType.ERC721
          : tokenType === TokenType.ERC1155
          ? AssetType.ERC1155
          : AssetType.CryptoPunk,
      type: RentalRequestType.TokenRequestByBorrower,
      payCurrency: currency?.currentAddress,
      payAmount: payAmount.toString(),
      rentalDuration: days * 24 * 3600,
      expireAt: new Date(Math.floor(expirationAt.getTime() / 1000) * 1000).toISOString(),
      rentalCreatedAt: new Date(
        Math.floor(new Date().getTime() / 1000) * 1000
      ).toISOString(),
      borrowerSignature: "",
      lenderSignature: "",
    };

    try {
      setIsCreatePending(true);
      term.borrowerSignature = await signRentalRequestFromBorrower(
        provider,
        term,
        dispatch
      );
      if (!term.borrowerSignature || term.borrowerSignature === "") {
        handleClose();
        return;
      }

      const result: any = await dispatch(createRentalRequest(term)).unwrap();
      if (result?.response) {
        if (result?.response?.status === 403) {
          dispatch(
            addAlert({
              message: activeRentaloffer
                ? "Failed to update the rental offer because your signature is expired or invalid."
                : "Failed to create a new rental offer because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(
            addAlert({ message: result?.response?.data.message, severity: "error" })
          );
        }
      } else {
        dispatch(
          addAlert({
            message: activeRentaloffer
              ? "The rental offer updated."
              : "A new rental offer created.",
          })
        );
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsCreatePending(false);
      handleClose();
      window.location.reload();
    }
    return;
  };

  const isInsufficientFund =
    payAmount && erc20Balance && (erc20Balance.eq(0) || payAmount.gt(erc20Balance));

  return (
    <Box className="flex fc" sx={{ my: "1em" }}>
      <Typography sx={{ mb: "1rem" }}>Rent duration</Typography>
      <Box className={`flex fr ${style["valueContainer"]}`}>
        <Box className={`flex fr ai-c ${style["leftSide"]}`}>
          <Select
            value={durationType}
            onChange={handleDurationTypeChange}
            variant="standard"
            sx={{ background: "transparent" }}
            className="borderless"
          >
            <MenuItem value="days">Days</MenuItem>
            <MenuItem value="weeks">Weeks</MenuItem>
            <MenuItem value="months">Months</MenuItem>
          </Select>
        </Box>
        <Box className={`flex fr fj-fs ${style["rightSide"]}`}>
          <TextField
            value={duration}
            type="number"
            onChange={handleDurationChange}
            variant="standard"
            InputProps={{
              disableUnderline: true,
            }}
            sx={{ width: "100%" }}
          />
        </Box>
      </Box>
      <Typography sx={{ mt: "1rem", mb: "1rem" }}>Amount to pay now</Typography>
      <Box className={`flex fr ai-c ${style["valueContainer"]}`}>
        <Box className={`flex fr ai-c ${style["leftSide"]}`}>
          <Box className="flex fr ai-c">
            <img
              style={{ height: "28px", width: "28px", marginRight: "5px" }}
              src={currency.icon}
              alt={`${currency.symbol} Token Icon`}
            />
            {currency.symbol}
          </Box>
        </Box>
        <Box className={`flex fr ${style["rightSide"]}`}>
          <Tooltip
            title={
              (!!currency && formatCurrency(Number(amount) * currency?.lastPrice, 2)) ||
              ""
            }
          >
            <TextField
              type="number"
              value={amount}
              variant="standard"
              InputProps={{
                disableUnderline: true,
              }}
              disabled
              sx={{ width: "100%" }}
            />
          </Tooltip>
          {Number(amount) * currency?.lastPrice <= 1000000 && (
            <Typography className={style["amountField"]}>
              {!!currency && formatCurrency(Number(amount) * currency?.lastPrice, 2)}
            </Typography>
          )}
        </Box>
      </Box>
      <Button
        variant="contained"
        onClick={() => {
          setShowConfirm(true);
        }}
        sx={{ mt: "2rem" }}
        disabled={!Number(duration) || isInsufficientFund}
      >
        {Number(amount) * currency?.lastPrice > 1000000
          ? "Offer exceeds max limit"
          : isInsufficientFund
          ? "Insufficient Fund"
          : activeRentaloffer
          ? "Update rental offer"
          : "Make rental offer"}
      </Button>

      <Dialog
        onClose={() => {
          setShowConfirm(false);
        }}
        open={showConfirm}
        sx={{ padding: "1.5em" }}
        fullWidth
        className={style["dialogContainer"]}
      >
        <Box className="flex fr fj-c">
          {dialogState === DialogState.DISCLAIMER && (
            <h1 style={{ margin: "0 0 0.5em 0" }}>NFT Renting</h1>
          )}
          {dialogState === DialogState.TERMS && (
            <h1 style={{ margin: "0 0 0.5em 0" }}>Offer details</h1>
          )}
        </Box>
        <Box
          className={`flex fr fj-fe ${style["header"]}`}
          sx={{ position: "absolute", right: "16px" }}
        >
          <IconButton onClick={handleClose}>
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
          {dialogState === DialogState.DISCLAIMER && (
            <>
              <span>
                Here are a few things must acknowledge before you continue:
                <span>
                  When you rent an NFT, you are granted access to the the NFT’s rental
                  wallet once the rental terms have been accepted by the owner.
                </span>
                <span>
                  While the rental agreement is in place, you as the renter will gain
                  temporary access to this NFT for the duration of the rental agreement
                  but not be able to transfer the NFT outside of NFT’s rental wallet .
                </span>
                <span>
                  Upon expiration of the rental agreement the rented NFT is automatically
                  transfer back to the owner.
                </span>
                <span>Funding for the rental terms must be paid upfront.</span>
              </span>
              <Button onClick={onAcceptTerms} variant="contained">
                Accept & continue
              </Button>
            </>
          )}
          {dialogState === DialogState.TERMS && (
            <>
              <Paper elevation={7} variant="outlined">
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
                  {duration} {durationType}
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
                  {(parseFloat(amount) * (10000 - platformFee)) / 10000}
                  &nbsp;&nbsp;
                  <Typography sx={{ color: "#aaaaaa", whiteSpace: "nowrap" }}>
                    (Rental fee)
                  </Typography>
                  <Typography className={style["amountField"]}>
                    ~
                    {formatCurrency(
                      Number((parseFloat(amount) * (10000 - platformFee)) / 10000) *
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
                  {(parseFloat(amount) * platformFee) / 10000}
                  &nbsp;&nbsp;
                  <Typography sx={{ color: "#aaaaaa", whiteSpace: "nowrap" }}>
                    (Platform fee)
                  </Typography>
                  <Typography className={style["amountField"]}>
                    ~
                    {formatCurrency(
                      Number((parseFloat(amount) * platformFee) / 10000) *
                        currency?.lastPrice,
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
                  {amount}
                  &nbsp;&nbsp;
                  <Typography className={style["amountField"]}>
                    ~{formatCurrency(Number(amount) * currency?.lastPrice, 2)}
                  </Typography>
                </Box>
              </Paper>
              {!erc20Allowance || erc20Allowance.lt(payAmount) ? (
                <Button
                  onClick={handleRequestAllowance}
                  variant="contained"
                  style={{ marginTop: "2rem" }}
                  disabled={isApprovePending}
                >
                  {isApprovePending ? (
                    <CircularProgress size={"1.75em"} sx={{ mb: "0 !important" }} />
                  ) : (
                    "Approve"
                  )}
                </Button>
              ) : (
                <Button
                  onClick={onCreateOffer}
                  variant="contained"
                  style={{ marginTop: "2rem" }}
                  disabled={isCreatePending}
                >
                  Create Offer
                </Button>
              )}
              <Button onClick={handleClose} variant="text">
                Cancel
              </Button>
            </>
          )}
        </Box>
      </Dialog>
    </Box>
  );
};

export default RentalOfferForm;
