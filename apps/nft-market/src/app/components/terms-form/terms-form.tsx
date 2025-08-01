import {
  checkErc20Allowance,
  checkNftPermission,
  loadPlatformFee,
  networks,
  requestErc20Allowance,
  requestNftPermission,
  selectErc20AllowanceByAddress,
  selectErc20BalanceByAddress,
  useWeb3Context,
} from "@fantohm/shared-web3";
import { formatCurrency, formatDateTimeString } from "@fantohm/shared-helpers";
import { ethValueToString } from "../../helpers/string-function";
import {
  Box,
  Button,
  CircularProgress,
  LinearProgress,
  MenuItem,
  Select,
  SelectChangeEvent,
  TextField,
  Typography,
} from "@mui/material";
import { AppDispatch, RootState } from "../../store";
import { BaseSyntheticEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import style from "./terms-form.module.scss";
import {
  Asset,
  AssetStatus,
  Listing,
  NftPriceProvider,
  Offer,
  OfferStatus,
  Terms,
  TermsType,
} from "../../types/backend-types";
import { createListing, updateListing } from "../../store/reducers/listing-slice";
import { selectNftPermFromAsset } from "../../store/selectors/wallet-selectors";
import { signTerms } from "../../helpers/signatures";
import {
  getOfferStatusFromTermId,
  useCreateOfferMutation,
  useGetNftPriceQuery,
  useUpdateTermsMutation,
} from "../../api/backend-api";
import { BigNumber, ethers } from "ethers";
import { addAlert } from "../../store/reducers/app-slice";
import {
  currencyInfo,
  Erc20Currency,
  getSymbolFromAddress,
} from "../../helpers/erc20Currency";
import { desiredNetworkId } from "../../constants/network";
import {
  selectCurrencies,
  selectCurrencyById,
} from "../../store/selectors/currency-selectors";
import { loadCurrencyFromId } from "../../store/reducers/currency-slice";
import ConfirmDialog from "../confirm-modal/confirm-dialog";
import { toFixedNumberString } from "../../helpers/string-function";

export interface TermsFormProps {
  type: "offer" | "borrow";
  asset: Asset;
  listing?: Listing;
  offerTerm?: Terms | null;
  isEdit?: boolean;
  onClose: (value: boolean) => void;
}

export type TermTypes = {
  [key: string]: number;
};

export const termTypes: TermTypes = {
  days: 1,
  weeks: 7,
  months: 30,
};

export const TermsForm = (props: TermsFormProps): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const { address, chainId, provider } = useWeb3Context();
  const currentTerm = props?.offerTerm || props?.listing?.term;
  const { data: nftPrices } = useGetNftPriceQuery({
    collection: props.asset.assetContractAddress,
    tokenId: props.asset.tokenId,
  });
  const currencies = useSelector((state: RootState) => selectCurrencies(state));
  const estimatedPrice = useMemo(() => {
    let price;
    if (nftPrices) {
      for (let i = 0; i < nftPrices.length; i++) {
        if (nftPrices[i].priceProvider === NftPriceProvider.Nabu) {
          return parseFloat(nftPrices[i].priceInUsd);
        }
        if (!price || price > parseFloat(nftPrices[i].priceInUsd)) {
          price = parseFloat(nftPrices[i].priceInUsd);
        }
      }
    }
    return price || 0;
  }, [nftPrices]);
  const preFillPrice = (estimatedPrice || 0) * 0.5;
  const maxFillPrice = (estimatedPrice || 0) * 1.5;

  // update term backend api call
  const [
    updateTerms,
    {
      isLoading: isTermsUpdateLoading,
      data: updateTermsResponse,
      reset: updateTermsReset,
    },
  ] = useUpdateTermsMutation();

  const calcDurationType = (days: number) => {
    if (days === 0) return "days";
    if (days % 7 === 0) {
      return "weeks";
    } else if (days % 30 === 0) {
      return "months";
    }
    return "days";
  };

  const calcDuration = (durationDay: number, exactType: string) => {
    return durationDay / termTypes[exactType];
  };
  // primary form pending state
  const [isPending, setIsPending] = useState(false);
  // primary term variables
  const [duration, setDuration] = useState(
    currentTerm?.duration != null
      ? calcDuration(currentTerm?.duration, calcDurationType(currentTerm?.duration))
      : "30"
  );
  const [durationType, setDurationType] = useState(
    currentTerm?.duration ? calcDurationType(currentTerm?.duration) : "days"
  );
  const [apr, setApr] = useState(
    currentTerm?.apr != null ? currentTerm?.apr.toString() : "25"
  );
  const [amount, setAmount] = useState(currentTerm?.amount.toString() || "1");
  const [repaymentAmount, setRepaymentAmount] = useState(2500);
  const [selectedCurrency, setSelectedCurrency] = useState(() => {
    // if there is an offerTerm, this is an offer form, use that currency
    if (props.offerTerm && props.offerTerm.currencyAddress) {
      return getSymbolFromAddress(props.offerTerm.currencyAddress || "");
    }
    // if this is a standard listing, use the currency from the listing
    if (props.listing && props.listing.term.type === TermsType.STANDARD) {
      return getSymbolFromAddress(currentTerm?.currencyAddress || "");
    }
    // for all other cases, default to wETH
    return "wETH";
  });
  const [confirmOpen, setConfirmOpen] = useState(false);

  // currency info
  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, `${selectedCurrency.toUpperCase()}_ADDRESS`)
  );

  const decimalAdjustedAmount = useMemo(
    () =>
      ethers.utils.parseUnits(toFixedNumberString(Number(amount), 6), currency?.decimals),
    [amount, currency]
  );

  const currencyBalance = useSelector((state: RootState) =>
    selectErc20BalanceByAddress(state, {
      walletAddress: address,
      currencyAddress: currency?.currentAddress || "",
    })
  );

  useEffect(() => {
    dispatch(loadCurrencyFromId(`${selectedCurrency.toUpperCase()}_ADDRESS`));
  }, [selectedCurrency]);

  // create offer api call
  const [createOffer, { reset: createOfferReset }] = useCreateOfferMutation();
  // select logged in user
  const { user } = useSelector((state: RootState) => state.backend);
  // nft permission status updates from state
  const {
    checkPermStatus,
    requestPermStatus,
    checkErc20AllowanceStatus,
    requestErc20AllowanceStatus,
    platformFees,
  } = useSelector((state: RootState) => state.wallet);
  // select perm status for this asset from state
  const hasPermission = useSelector((state: RootState) =>
    selectNftPermFromAsset(state, props.asset)
  );

  // select the USDB allowance provided to lending contract for this address
  const erc20Allowance = useSelector((state: RootState) =>
    selectErc20AllowanceByAddress(state, {
      walletAddress: address,
      erc20TokenAddress: currency?.currentAddress || "",
    })
  );

  const platformFeeAmtGwei: BigNumber = useMemo(() => {
    if (!platformFees[currency?.currentAddress]) return ethers.BigNumber.from(0);
    if (+amount === 0) return BigNumber.from(0);
    return BigNumber.from(platformFees[currency?.currentAddress])
      .mul(decimalAdjustedAmount)
      .div(10000);
  }, [currency?.currentAddress, amount, platformFees]);

  const insufficientBalance = useMemo(() => {
    return (
      currencyBalance &&
      amount &&
      platformFeeAmtGwei &&
      currencyBalance.lt(decimalAdjustedAmount.add(platformFeeAmtGwei))
    );
  }, [currencyBalance, amount, platformFeeAmtGwei]);

  const likelihoodPercent = useMemo(() => {
    const borrowAmount = Number(amount) * currency?.lastPrice;
    if (estimatedPrice && estimatedPrice > 0) {
      return Math.max(((estimatedPrice - borrowAmount) * 100) / estimatedPrice, 0);
    }
    return 0;
  }, [estimatedPrice, amount, currency]);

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

  // request permission to access the NFT from the contract
  const handlePermissionRequest = useCallback(async () => {
    if (chainId && address && props.asset.assetContractAddress && provider) {
      try {
        setIsPending(true);
        await dispatch(
          requestNftPermission({
            networkId: chainId,
            provider,
            walletAddress: address,
            assetAddress: props.asset.assetContractAddress,
            tokenId: props.asset.tokenId,
          })
        ).unwrap();
      } catch (e) {
        dispatch(
          addAlert({
            message:
              "Unable to approve this nft. Maybe you have no enough gas or this nft is expired.",
            severity: "error",
          })
        );
      }
    } else {
      dispatch(
        addAlert({
          message: "Unable to process permission request.",
          severity: "error",
        })
      );
    }
  }, [chainId, address, props.asset.assetContractAddress]);

  // check the contract to see if we have perms already
  useEffect(() => {
    if (chainId && address && props.asset.assetContractAddress && provider && isOwner) {
      dispatch(
        checkNftPermission({
          networkId: chainId,
          provider,
          walletAddress: address,
          assetAddress: props.asset.assetContractAddress,
          tokenId: props.asset.tokenId,
        })
      );
    }
  }, [chainId, address, props.asset.assetContractAddress]);

  // check to see if we have an approval for the amount required for this txn
  useEffect(() => {
    if (user.address && provider && currency && !erc20Allowance) {
      dispatch(
        checkErc20Allowance({
          networkId: desiredNetworkId,
          provider,
          walletAddress: user.address,
          assetAddress: currency.currentAddress,
        })
      );
    }
  }, [user.address, provider, currency, erc20Allowance]);

  // watch the status of the wallet for pending txns to clear
  useEffect(() => {
    if (
      checkPermStatus !== "loading" &&
      requestPermStatus !== "loading" &&
      requestErc20AllowanceStatus !== "loading" &&
      checkErc20AllowanceStatus !== "loading"
    ) {
      setIsPending(false);
    } else {
      setIsPending(true);
    }
  }, [
    checkPermStatus,
    requestPermStatus,
    requestErc20AllowanceStatus,
    checkErc20AllowanceStatus,
  ]);

  const isOwner = useMemo(() => {
    return address?.toLowerCase() === props.asset?.owner?.address?.toLowerCase();
  }, [props.asset, address]);

  const handleCreateListing = async () => {
    if (!provider || !chainId) return;
    if (maxFillPrice && Number(amount) * currency.lastPrice > maxFillPrice) {
      dispatch(
        addAlert({
          message: "Can't set more than 150% of nft price.",
          severity: "error",
        })
      );
      return;
    }
    // send listing data to backend
    let asset: Asset;
    if (props.asset.status === AssetStatus.New) {
      asset = { ...props.asset, owner: user };
    } else {
      asset = { ...props.asset, status: AssetStatus.Listed };
    }
    const expirationAt = new Date(Date.now() + 86400 * 1000 * 7);
    // const message =
    //   "Please sign this transaction to post your NFT as collateral. This won't incur a gas fee.";
    const term: Terms = {
      amount: Number(amount),
      apr: Number(apr),
      duration: termTypes[durationType] * Number(duration),
      expirationAt: expirationAt.toISOString(),
      signature: "",
      currencyAddress: currency?.currentAddress,
      type: TermsType.STANDARD,
    };
    try {
      setIsPending(true);
      term.signature = await signTerms(
        provider,
        asset.owner?.address || "",
        chainId,
        asset.assetContractAddress,
        asset.tokenId,
        term,
        currency,
        dispatch
      );
      if (!term.signature || term.signature === "") {
        setIsPending(false);
        props.onClose(true);
        return;
      }

      const result: any = await dispatch(createListing({ term, asset })).unwrap();
      if (result?.response) {
        if (result?.response?.status === 403) {
          dispatch(
            addAlert({
              message:
                "Failed to list this asset because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(
            addAlert({ message: result?.response?.data.message, severity: "error" })
          );
        }
      } else {
        dispatch(addAlert({ message: "This asset is listed." }));
      }
    } catch (e) {
      setIsPending(false);
      console.log(e);
    } finally {
      props.onClose(true);
    }
    return;
  };

  const handleUpdateTerms = async () => {
    if (!provider || !chainId || !props.listing) {
      return;
    }
    try {
      let asset: Asset;
      if (props.asset.status === AssetStatus.New) {
        asset = { ...props.asset, owner: user };
      } else {
        asset = props.asset;
      }
      const expirationAt = new Date(Date.now() + 86400 * 1000 * 7);
      setIsPending(true);
      const offerStatus = await getOfferStatusFromTermId(currentTerm?.id || "");
      if (
        offerStatus &&
        offerStatus !== OfferStatus.Ready &&
        offerStatus !== OfferStatus.Rejected
      ) {
        setIsPending(false);
        dispatch(
          addAlert({
            message: `Failed to update a term because your offer is already ${offerStatus.valueOf()}`,
            severity: "error",
          })
        );
        props.onClose(true);
        return;
      }
      // send listing data to backend
      const term: Terms = {
        ...currentTerm,
        amount: Number(amount),
        apr: Number(apr),
        duration: termTypes[durationType] * Number(duration),
        expirationAt: expirationAt.toISOString(),
        signature: "",
        currencyAddress: currency?.currentAddress,
        type: TermsType.STANDARD,
      };

      term.signature = await signTerms(
        provider,
        asset.owner?.address || "",
        chainId,
        asset.assetContractAddress,
        asset.tokenId,
        term,
        currency,
        dispatch
      );
      if (!term.signature || term.signature === "") {
        props.onClose(true);
        return;
      }
      const result: any = await updateTerms(term);
      if (result?.error) {
        if (result?.error?.status === 403) {
          dispatch(
            addAlert({
              message:
                "Failed to update a term because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(addAlert({ message: result?.error?.data.message, severity: "error" }));
        }
      } else {
        dispatch(addAlert({ message: "Terms have been updated." }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
      props.onClose(true);
    }
    return;
  };

  useEffect(() => {
    if (
      !isTermsUpdateLoading &&
      typeof updateTermsResponse !== "undefined" &&
      props.listing
    ) {
      dispatch(updateListing({ ...props.listing, term: updateTermsResponse }));
    }
    if (!isTermsUpdateLoading && updateTermsResponse) {
      updateTermsReset();
      props.onClose(true);
    }
  }, [isTermsUpdateLoading, updateTermsResponse, props.listing]);

  const handleDurationChange = (event: BaseSyntheticEvent) => {
    const re = /^[0-9\b]+$/;
    if (event.target.value === "" || re.test(event.target.value)) {
      setDuration(event.target.value);
    }
  };

  const handleDurationTypeChange = (event: SelectChangeEvent) => {
    if (!["days", "weeks", "months"].includes(event.target.value)) {
      console.warn("invalid duration type");
      return;
    }
    setDurationType(event.target.value);
  };

  const handleAprChange = (event: BaseSyntheticEvent) => {
    const re = /^[0-9\b]+$/;
    if (event.target.value === "" || re.test(event.target.value)) {
      setApr(event.target.value);
    }
  };

  const handleAmountChange = (newAmount: string) => {
    if (+newAmount >= 1000000000) return;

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

  useEffect(() => {
    if (!currency) {
      return;
    }
    const match: [string, Erc20Currency] | undefined = Object.entries(currencies).find(
      ([, entryCurrency]) =>
        entryCurrency.currentAddress?.toLowerCase() ===
        currentTerm?.currencyAddress?.toLowerCase()
    );
    const currentCurrencyPrice = match ? match[1]?.lastPrice : 1;
    if (
      currency.currentAddress?.toLowerCase() ===
      currentTerm?.currencyAddress?.toLowerCase()
    ) {
      handleAmountChange(
        (
          (Number(currentTerm?.amount) * currentCurrencyPrice) /
          currency.lastPrice
        ).toString()
      );
    } else {
      if (props?.offerTerm) {
        handleAmountChange(
          (
            (Number(currentTerm?.amount) * currentCurrencyPrice) /
            currency.lastPrice
          ).toString()
        );
      } else if (preFillPrice) {
        handleAmountChange((preFillPrice / currency.lastPrice).toString());
      }
    }
  }, [currency]);

  // calculate repayment totals
  useEffect(() => {
    const wholePercent =
      ((termTypes[durationType] * Number(duration)) / 365) * Number(apr);
    const realPercent = wholePercent / 100;
    const _repaymentAmount = Number(amount) * realPercent;
    setRepaymentAmount(_repaymentAmount);
    //setRepaymentTotal(_repaymentAmount + amount);
  }, [durationType, duration, amount, apr]);

  // make offer logic
  const handleMakeOffer = async () => {
    if (
      !props.listing ||
      !provider ||
      !props.asset.owner ||
      Number(amount) === 0 ||
      Number(duration) < 1 ||
      Number(apr) === 0
    )
      return;
    const expirationAt = new Date(Date.now() + 86400 * 1000 * 7);
    const { id, ...listingTerm } = props.listing.term;
    const preSigTerm: Terms = {
      ...listingTerm,
      amount: Number(amount),
      duration: termTypes[durationType] * Number(duration),
      apr: Number(apr),
      expirationAt: expirationAt.toISOString(),
      signature: "",
      currencyAddress: currency?.currentAddress,
    };

    try {
      setIsPending(true);
      const signature = await signTerms(
        provider,
        props.listing.asset.wallet || "",
        desiredNetworkId,
        props.asset.assetContractAddress,
        props.asset.tokenId,
        preSigTerm,
        currency,
        dispatch
      );
      if (!signature || signature === "") {
        props.onClose(true);
        return;
      }
      const term: Terms = {
        ...preSigTerm,
        signature,
      };

      const offer: Offer = {
        lender: user,
        assetListing: props.listing,
        term,
        status: OfferStatus.Ready,
      };
      const result: any = await createOffer(offer);
      if (result?.error) {
        if (result?.error?.status === 403) {
          dispatch(
            addAlert({
              message:
                "Failed to send an offer because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(addAlert({ message: result?.error?.data.message, severity: "error" }));
        }
      } else {
        createOfferReset();
        dispatch(addAlert({ message: "Offer sent." }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
      props.onClose(true);
    }
  };

  // request allowance necessary to create loan with these term
  const handleRequestAllowance = useCallback(() => {
    if (provider && address && props.listing) {
      setIsPending(true);

      let approveAmounts;
      if (
        currency.currentAddress === networks[desiredNetworkId].addresses["USDT_ADDRESS"]
      ) {
        approveAmounts = ethers.constants.MaxUint256;
      } else {
        approveAmounts = decimalAdjustedAmount.add(platformFeeAmtGwei);
      }

      dispatch(
        requestErc20Allowance({
          networkId: desiredNetworkId,
          provider,
          walletAddress: address,
          assetAddress: currency?.currentAddress,
          amount: approveAmounts,
        })
      );
    }
  }, [chainId, address, amount, provider, currency, platformFees]);

  const handleCurrencyChange = (event: SelectChangeEvent<string>) => {
    setSelectedCurrency(event.target.value);
  };

  return (
    <Box className={`flex fc ${style["makeOfferForm"]}`} sx={{ padding: "1em" }}>
      <Box className="flex fc" sx={{ mb: "1em" }}>
        <Typography sx={{ mb: "0.5em" }}>
          How much would you like to {props.type || "borrow"}?
        </Typography>
        <Box
          className={`${style["valueContainer"]}`}
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            pb: { xs: "0", sm: "1em" },
          }}
        >
          <Box
            className={`flex fr ai-c ${style["leftSide"]}`}
            sx={{ width: { xs: "100%", sm: "25%" } }}
          >
            <Select
              value={currency?.symbol}
              onChange={handleCurrencyChange}
              variant="standard"
              sx={{ background: "transparent" }}
              className="borderless"
            >
              {Object.entries(currencyInfo).map(([tokenId, currencyDetails]) => {
                // Hide usdb
                if (tokenId?.toLowerCase() === "usdb_address") {
                  return null;
                }
                return (
                  <MenuItem
                    value={currencyDetails.symbol}
                    key={`currency-option-item-${tokenId}`}
                  >
                    <Box className="flex fr ai-c">
                      <img
                        style={{ height: "28px", width: "28px", marginRight: "5px" }}
                        src={currencyDetails.icon}
                        alt={`${currencyDetails.symbol} Token Icon`}
                      />
                      {currencyDetails.symbol}
                    </Box>
                  </MenuItem>
                );
              })}
            </Select>
          </Box>
          <Box
            className={`flex fr ${style["rightSide"]}`}
            sx={{
              width: { xs: "100%", sm: "75%" },
              pl: { xs: "0", sm: "10px" },
              py: { xs: "10px", sm: "0" },
            }}
          >
            <TextField
              type="number"
              value={ethValueToString(amount?.toString())}
              onChange={(e: BaseSyntheticEvent) => handleAmountChange(e.target.value)}
              variant="standard"
              InputProps={{
                disableUnderline: true,
              }}
            />
            <Box
              className={`flex ai-c ${style["amountField"]}`}
              sx={{
                textOverflow: "ellipsis",
                overflow: "hidden",
                color: "#aaaaaa",
                paddingLeft: "10px",
              }}
            >
              {!!currency && formatCurrency(Number(amount) * currency?.lastPrice, 2)}
            </Box>
          </Box>
        </Box>
      </Box>
      <Box className="flex fc" sx={{ mb: "1em" }}>
        <Box sx={{ display: "flex" }}>
          <Typography sx={{ mb: "0.5em" }}>Set loan duration</Typography>
          <Typography sx={{ mb: "0.5em" }}>&nbsp;(Minimum Duration is 1 day)</Typography>
        </Box>
        <Box
          className={`${style["valueContainer"]}`}
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            pb: { xs: "0", sm: "1em" },
          }}
        >
          <Box
            className={`flex fr ai-c ${style["leftSide"]}`}
            sx={{ width: { xs: "100%", sm: "25%" } }}
          >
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
          <Box
            className={`flex fr ${style["rightSide"]}`}
            sx={{
              width: { xs: "100%", sm: "75%" },
              pl: { xs: "0", sm: "10px" },
              py: { xs: "10px", sm: "0" },
            }}
          >
            <TextField
              value={duration}
              type="number"
              onChange={handleDurationChange}
              variant="standard"
              InputProps={{
                disableUnderline: true,
              }}
            />
          </Box>
        </Box>
      </Box>
      <Box className="flex fc" sx={{ mb: "2em" }}>
        <Box className="flex fj-sb" sx={{ mb: "0.5em" }}>
          <Typography>Set repayment APR</Typography>
          <Typography className={style["inputHelper"]} sx={{ pr: { xs: 0, sm: 11 } }}>
            Interest
          </Typography>
        </Box>
        <Box
          className={`${style["valueContainer"]}`}
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            pb: { xs: "0", sm: "1em" },
          }}
        >
          <Box
            className={`flex fr ai-c ${style["leftSide"]}`}
            sx={{ width: { xs: "100%", sm: "25%" } }}
          >
            APR
          </Box>
          <Box
            className={`flex fr ${style["rightSide"]}`}
            sx={{
              width: { xs: "100%", sm: "75%" },
              pl: { xs: "0", sm: "10px" },
              py: { xs: "10px", sm: "0" },
            }}
          >
            <Box className="flex fr" component="div">
              <TextField
                value={apr}
                type="number"
                onChange={handleAprChange}
                variant="standard"
                InputProps={{
                  disableUnderline: true,
                }}
              />
            </Box>
            <Box
              className={`flex ai-c ${style["amountField"]}`}
              sx={{
                textOverflow: "ellipsis",
                overflow: "hidden",
                color: "#aaaaaa",
                paddingLeft: "10px",
              }}
            >
              {formatCurrency(repaymentAmount * currency?.lastPrice, 2)}
            </Box>
          </Box>
        </Box>
      </Box>
      {props.type !== "offer" && (
        <Box className="flex fc" sx={{ mt: "1em", mb: "2em" }}>
          <Box className="flex fj-sb" sx={{ mb: "0.5em" }}>
            <Typography>Likelihood of approval</Typography>
            {!!estimatedPrice && Number(amount) !== 0 && (
              <>
                {likelihoodPercent < 51 && (
                  <Typography sx={{ color: "#E52659" }}>Low</Typography>
                )}
                {likelihoodPercent >= 51 && likelihoodPercent < 75 && (
                  <Typography sx={{ color: "#D0850D" }}>Medium</Typography>
                )}
                {likelihoodPercent >= 75 && (
                  <Typography sx={{ color: "#1B9385" }}>High</Typography>
                )}
              </>
            )}
          </Box>

          <LinearProgress
            variant="determinate"
            value={estimatedPrice && Number(amount) !== 0 ? likelihoodPercent : 0}
            className={
              likelihoodPercent < 51
                ? style["progress-low"]
                : likelihoodPercent < 75
                ? style["progress-medium"]
                : style["progress-high"]
            }
            sx={{
              backgroundColor: "RGBA(126,154,169,0.21)",
              width: "100%",
              height: "10px",
              borderRadius: "5px",
            }}
          />

          <Box className="flex" sx={{ mb: "0.5em", mt: "0.5em" }}>
            {!!estimatedPrice && Number(amount) !== 0 && (
              <>
                <Typography>
                  The{" "}
                  <a href="https://www.liqdnft.com/blog/what-is-ltv-and-its-importance">
                    LTV
                  </a>{" "}
                  ratio indicates there is a
                </Typography>
                {likelihoodPercent < 51 && (
                  <Typography sx={{ color: "#E52659" }}>
                    &nbsp;high risk for the lender
                  </Typography>
                )}
                {likelihoodPercent >= 51 && likelihoodPercent < 75 && (
                  <Typography sx={{ color: "#D0850D" }}>
                    &nbsp;medium risk for the lender
                  </Typography>
                )}
                {likelihoodPercent >= 75 && (
                  <Typography sx={{ color: "#1B9385" }}>
                    &nbsp;low risk for the lender
                  </Typography>
                )}
              </>
            )}
          </Box>
        </Box>
      )}
      {isOwner && !hasPermission && !isPending && (
        <Button
          variant="contained"
          onClick={handlePermissionRequest}
          disabled={Number(duration) < 1 || Number(amount) === 0 || Number(apr) === 0}
        >
          Allow Liqd to Access your NFT
        </Button>
      )}
      {isOwner && hasPermission && !isPending && !props.listing && (
        <Button
          variant="contained"
          onClick={handleCreateListing}
          disabled={Number(duration) < 1 || Number(amount) === 0 || Number(apr) === 0}
        >
          Get liquidity
        </Button>
      )}
      {isOwner && hasPermission && !isPending && props.listing && (
        <Button
          variant="contained"
          onClick={handleUpdateTerms}
          disabled={Number(duration) < 1 || Number(amount) === 0 || Number(apr) === 0}
        >
          Update Terms (no cost)
        </Button>
      )}
      {!isOwner && // not owner, making an offer
        !isPending && // no pending actions
        props.listing && // listing exists
        !!erc20Allowance && // has allowance
        !insufficientBalance && // has sufficient balance
        erc20Allowance.gte(decimalAdjustedAmount.add(platformFeeAmtGwei)) && (
          <Button
            variant="contained"
            onClick={() => setConfirmOpen(true)}
            disabled={Number(duration) < 1 || Number(amount) === 0 || Number(apr) === 0}
          >
            {props?.isEdit ? "Edit" : "Make"} Offer
          </Button>
        )}
      {insufficientBalance && !isOwner && !isPending && (
        <Button variant="contained" disabled={true}>
          Insufficient funds
        </Button>
      )}
      {!isOwner &&
        !isPending &&
        props.listing &&
        !insufficientBalance &&
        (!erc20Allowance ||
          erc20Allowance.lt(decimalAdjustedAmount.add(platformFeeAmtGwei))) && (
          <Button
            variant="contained"
            onClick={handleRequestAllowance}
            disabled={Number(duration) < 1 || Number(amount) === 0 || Number(apr) === 0}
          >
            Allow Liqd to Access your {currency?.symbol}
          </Button>
        )}
      {(+amount <= 0 || +apr <= 0 || +duration <= 0) && (
        <Box className="flex fr fj-c" sx={{ color: "#ef4444" }}>
          Terms values must be greater than zero
        </Box>
      )}
      {isPending && (
        <Button variant="contained" disabled>
          <CircularProgress size={"1.75em"} />
        </Button>
      )}
      <ConfirmDialog
        title="Confirm Create Offer"
        open={confirmOpen}
        principal={
          Number(amount) -
          +ethers.utils.formatUnits(platformFeeAmtGwei, currency.decimals)
        }
        platformFee={+ethers.utils.formatUnits(platformFeeAmtGwei, currency.decimals)}
        currencySymbol={currency?.symbol}
        interest={repaymentAmount}
        duration={termTypes[durationType] * Number(duration)}
        setOpen={setConfirmOpen}
        onConfirm={props?.isEdit ? handleUpdateTerms : handleMakeOffer}
      />
    </Box>
  );
};

export default TermsForm;
