/* eslint-disable jsx-a11y/img-redundant-alt */
/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { BigNumber, ethers, utils } from "ethers";
import { BaseSyntheticEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  Grid,
  IconButton,
  MenuItem,
  Select,
  SelectChangeEvent,
  TextField,
  TextFieldProps,
  Tooltip,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { CancelOutlined, InfoOutlined, ReportProblem } from "@mui/icons-material";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { LocalizationProvider, MobileDateTimePicker } from "@mui/x-date-pickers";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { formatCurrency } from "@fantohm/shared-helpers";
import {
  checkErc20Allowance,
  erc165Abi,
  ercType,
  getLendingAddressConfig,
  loadErc20Balance,
  requestErc20Allowance,
  selectErc20AllowanceByAddress,
  selectErc20BalanceByAddress,
  TokenType,
  useWeb3Context,
} from "@fantohm/shared-web3";
import { AppDispatch, RootState } from "../../store";
import { addAlert } from "../../store/reducers/app-slice";
import { signCOfferTerms } from "../../helpers/signatures";
import {
  currencyInfo,
  getErc20CurrencyFromAddress,
  getSymbolFromAddress,
} from "../../helpers/erc20Currency";
import { selectCurrencyById } from "../../store/selectors/currency-selectors";
import BlueChip from "../../../assets/icons/blue-chip.svg";
import { desiredNetworkId } from "../../constants/network";
import {
  AssetStatus,
  AssetType,
  COffer,
  Collection,
  ListingStatus,
  Terms,
  TermsType,
} from "../../types/backend-types";
import {
  useCreateCOfferMutation,
  useUpdateCOfferMutation,
  useGetCOffersQuery,
  useGetListingsQuery,
} from "../../api/backend-api";
import { loadCurrencyFromId } from "../../store/reducers/currency-slice";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";
import { toFixedNumberString } from "../../helpers/string-function";
import style from "./make-coffer.module.scss";

export interface MakeCOfferProps {
  handleViewAll: (collection: string) => void;
  collection: Collection;
  onClose: () => void;
  coffer?: COffer;
  onDone?: () => void;
}

export enum DialogState {
  DETAILS,
  TERMS,
  FINAL,
}

type Expiry = {
  title: string;
  value: number;
};

const defaultExpiries: Expiry[] = [
  { title: "1 day", value: 1 },
  { title: "7 days", value: 7 },
  { title: "1 month", value: 30 },
  { title: "Custom", value: 0.5 },
];

export const MakeCOffer = ({
  collection,
  handleViewAll,
  onClose,
  coffer,
  onDone,
}: MakeCOfferProps): JSX.Element => {
  const { provider, address } = useWeb3Context();
  const dispatch: AppDispatch = useDispatch();
  const navigate = useNavigate();
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const [dialogState, setDialogState] = useState<DialogState>(
    coffer ? DialogState.TERMS : DialogState.DETAILS
  );
  const [duration, setDuration] = useState(`${coffer ? coffer.term.duration : 1}`);
  const [apr, setApr] = useState(`${coffer ? coffer.term.apr : 0}`);
  const [amount, setAmount] = useState(coffer ? `${coffer.term.amount}` : "0");
  const [expireTime, setExpireTime] = useState(
    coffer ? new Date(coffer.term.expirationAt) : new Date(Date.now() + 86400 * 1000)
  );
  const [expiry, setExpiry] = useState(
    coffer ? defaultExpiries[defaultExpiries.length - 1] : defaultExpiries[0]
  );
  const [count, setCount] = useState("1");
  const [repaymentAmount, setRepaymentAmount] = useState(0);
  const [isPending, setIsPending] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(
    coffer ? getSymbolFromAddress(coffer.term.currencyAddress) : "wETH"
  );
  const [createCOffer] = useCreateCOfferMutation();
  const [updateCOffer] = useUpdateCOfferMutation();

  const previewNotAvailable =
    themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight;

  useEffect(() => {
    dispatch(loadCurrencyFromId(`${selectedCurrency.toUpperCase()}_ADDRESS`));
  }, [selectedCurrency]);

  // calculate repayment totals
  useEffect(() => {
    const wholePercent = (+duration * +apr) / 365;
    const realPercent = wholePercent / 100;
    const _repaymentAmount = +amount * realPercent;
    setRepaymentAmount(_repaymentAmount);
  }, [duration, amount, apr]);

  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, `${selectedCurrency.toUpperCase()}_ADDRESS`)
  );

  const decimalAdjustedAmount = useMemo(
    () =>
      ethers.utils.parseUnits(toFixedNumberString(Number(amount), 6), currency?.decimals),
    [amount, currency]
  );

  useEffect(() => handleAmountChange(amount), [currency]);

  const currencyBalance = useSelector((state: RootState) =>
    selectErc20BalanceByAddress(state, {
      walletAddress: address,
      currencyAddress: currency?.currentAddress || "",
    })
  );

  const { user } = useSelector((state: RootState) => state.backend);

  const { data: listingsData } = useGetListingsQuery({ status: ListingStatus.Listed });

  const { platformFees, checkErc20AllowanceStatus, requestErc20AllowanceStatus } =
    useSelector((state: RootState) => state.wallet);

  const platformFeeAmtGwei: BigNumber = useMemo(() => {
    if (!platformFees[currency?.currentAddress]) return BigNumber.from(0);
    if (+amount === 0) return BigNumber.from(0);
    return BigNumber.from(platformFees[currency?.currentAddress])
      .mul(decimalAdjustedAmount)
      .div(10000);
  }, [currency?.currentAddress, amount, platformFees]);

  const erc20Allowance = useSelector((state: RootState) =>
    selectErc20AllowanceByAddress(state, {
      walletAddress: address,
      erc20TokenAddress: currency?.currentAddress || "",
    })
  );

  const insufficientAllowance = useMemo(() => {
    return (
      erc20Allowance &&
      amount.length > 0 &&
      erc20Allowance.lt(decimalAdjustedAmount.add(platformFeeAmtGwei).mul(count))
    );
  }, [
    amount,
    count,
    erc20Allowance,
    checkErc20AllowanceStatus,
    requestErc20AllowanceStatus,
  ]);

  const listings = useMemo(() => {
    return (listingsData || []).filter(
      (x) =>
        x.asset.assetContractAddress?.toLowerCase() ===
          collection.contractAddress?.toLowerCase() &&
        new Date(x.term.expirationAt).getTime() >= new Date().getTime() &&
        x.asset.status === AssetStatus.Listed
    );
  }, [listingsData]);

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

  useEffect(() => {
    if (!user.address || !currency) return;
    dispatch(
      loadErc20Balance({
        networkId: desiredNetworkId,
        address: user.address,
        currencyAddress: currency.currentAddress,
      })
    );
  }, [user.address, currency]);

  const handleClose = () => {
    onClose();
    // resetting state displays content before the window rerenders.
    // Adding timeout so user doesn't see it.
    setTimeout(() => {
      setDialogState(DialogState.DETAILS);
    }, 300);
  };

  const onMake = async () => {
    if (dialogState === DialogState.DETAILS) setDialogState(DialogState.TERMS);
    else if (!coffer) {
      setDialogState(DialogState.FINAL);
      setAmount("" + +amount);
      setDuration("" + +duration);
      setApr("" + +apr);
    } else {
      if (!provider || expireTime.getTime() <= Date.now()) return;

      setIsPending(true);

      try {
        const term: Terms = {
          amount: +amount,
          apr: +apr,
          duration: +duration,
          expirationAt: expireTime.toISOString(),
          signature: "",
          currencyAddress: currency.currentAddress,
          type: TermsType.STANDARD,
        };
        term.signature = await signCOfferTerms(
          provider,
          address,
          collection.contractAddress,
          term,
          currency,
          dispatch
        );
        if (!term.signature || term.signature === "") {
          onClose();
          return;
        }

        const result: any = await updateCOffer({
          id: coffer.id,
          lender: coffer.lender,
          collection: coffer.collection,
          term,
          nftType: coffer.nftType,
        });

        if (result?.error) {
          if (result?.error?.status === 403) {
            dispatch(
              addAlert({
                message: "Failed to update the collection offer",
                severity: "error",
              })
            );
          } else {
            dispatch(
              addAlert({ message: result?.error?.data.message, severity: "error" })
            );
          }
        } else dispatch(addAlert({ message: "Offer updated successfully." }));
      } catch (e) {
        console.log(e);
      } finally {
        onDone && onDone();
        setIsPending(false);
      }
    }
  };

  const handleCurrencyChange = (event: SelectChangeEvent<string>) =>
    setSelectedCurrency(event.target.value);

  const handleDurationChange = (event: BaseSyntheticEvent) => {
    const re = /^[0-9\b]+$/;
    if (event.target.value === "" || re.test(event.target.value)) {
      setDuration(event.target.value);
    }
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
      setAmount(
        parseInt(integerPart) + "." + decimalPart.substring(0, currency?.decimals)
      );
    } else {
      setAmount(newAmount);
    }
  };

  const handleExpiryChange = (event: SelectChangeEvent<string>) => {
    const selectedExpiry = defaultExpiries.find((x) => x.value === +event.target.value)!;
    setExpiry(selectedExpiry);
    setExpireTime(new Date(Date.now() + +selectedExpiry.value * 86400 * 1000));
  };

  // request allowance necessary to create loan with these term
  const handleRequestAllowance = useCallback(async () => {
    if (provider && address) {
      setIsPending(true);

      try {
        await dispatch(
          requestErc20Allowance({
            networkId: desiredNetworkId,
            provider,
            walletAddress: address,
            assetAddress: currency?.currentAddress,
            amount: decimalAdjustedAmount.add(platformFeeAmtGwei).mul(count),
            lendingContractAddress:
              getLendingAddressConfig(desiredNetworkId).currentVersion,
          })
        );
      } catch (e) {
        console.log(e);
      } finally {
        setIsPending(false);
      }
    }
  }, [address, amount, provider, currency, count]);

  const handleMakeOffer = async () => {
    if (!provider || expireTime.getTime() <= Date.now()) return;

    setIsPending(true);

    try {
      const nftContract = new ethers.Contract(collection.contractAddress, erc165Abi);
      const contractType = await ercType(nftContract);

      let i;
      for (i = 0; i < +count; i++) {
        const term: Terms = {
          amount: +amount,
          apr: +apr,
          duration: +duration,
          expirationAt: new Date(expireTime.getTime() + i * 1000).toISOString(),
          signature: "",
          currencyAddress: currency.currentAddress,
          type: TermsType.STANDARD,
        };
        term.signature = await signCOfferTerms(
          provider,
          address,
          collection.contractAddress,
          term,
          currency,
          dispatch
        );
        if (!term.signature || term.signature === "") {
          onClose();
          return;
        }

        const result: any = await createCOffer({
          lender: user,
          collection: collection.contractAddress,
          term,
          nftType:
            contractType === TokenType.ERC721
              ? AssetType.ERC721
              : contractType === TokenType.ERC1155
              ? AssetType.ERC1155
              : AssetType.CryptoPunk,
        });

        if (result?.error) {
          if (result?.error?.status === 403) {
            dispatch(
              addAlert({
                message: "Failed to create a collection offer",
                severity: "error",
              })
            );
          } else {
            dispatch(
              addAlert({ message: result?.error?.data.message, severity: "error" })
            );
          }
          break;
        }
      }
      if (i === +count)
        dispatch(
          addAlert({
            message: `Made ${count} offer${+count > 1 ? "s" : ""} successfully.`,
          })
        );
    } catch (e) {
      console.log(e);
    } finally {
      onClose();
      setIsPending(false);
    }
  };

  const customButtonStyle = () => ({
    color: "white !important",
    background: (themeType === "light" ? "black" : "#374FFF") + " !important",
  });

  const bestCurrencySymbol = useMemo(() => {
    return collection.bestOfferCurrency
      ? getErc20CurrencyFromAddress(collection.bestOfferCurrency).symbol
      : "wETH";
  }, [collection]);

  const renderExpiryPicker = (props: TextFieldProps): JSX.Element => {
    const date = new Date(props.inputProps!["value"]);
    const dateStr = format(date, "d MMM y");
    const timeStr = format(date, "HH:mm");
    const { inputProps, ...otherProps } = props;
    const dateProps = {
      ...otherProps,
      inputProps: { ...inputProps, value: dateStr },
    };
    const timeProps = {
      ...otherProps,
      inputProps: { ...inputProps, value: timeStr },
    };

    return (
      <>
        <TextField {...dateProps} className={style["dateInput"]} />
        <TextField {...timeProps} className={style["timeInput"]} />
      </>
    );
  };

  return (
    <Dialog
      open
      fullWidth
      onClose={handleClose}
      sx={{ padding: { xs: 0, md: "1.5em" } }}
      className={style["dialogContainer"]}
    >
      <Box className="flex fr fj-c">
        <h1 style={{ margin: "0 0 0.5em 0" }}>
          {dialogState === DialogState.DETAILS
            ? "Collection"
            : `${coffer ? "Edit" : "Make"} collection offer`}
        </h1>
      </Box>
      <Box className="flex fr fj-fe" sx={{ position: "absolute", right: "16px" }}>
        <IconButton onClick={handleClose}>
          <CancelOutlined />
        </IconButton>
      </Box>
      <Box
        className={`flex fc ${style["body"]}`}
        sx={{ borderTop: "1px solid #aaaaaa", paddingTop: "1em" }}
      >
        {dialogState !== DialogState.FINAL && (
          <Box className="flex">
            <img
              src={collection.imageUrl}
              alt="image"
              style={{
                width: "90px",
                height: "90px",
                background: "gray",
                borderRadius: "20px",
                border: "4px solid white",
                marginRight: "1em",
              }}
            />
            <Box>
              <Box className="flex fr ai-c" sx={{ mt: "0.5em" }}>
                <Typography fontWeight={600}>{collection.name}</Typography>
                {collection.verified ? (
                  <img
                    src={BlueChip}
                    style={{
                      width: "fit-content",
                      marginLeft: "5px",
                    }}
                    alt="blue-chip"
                  />
                ) : (
                  <ReportProblem />
                )}
              </Box>
              <Grid container>
                <Grid item sx={{ color: "gray" }}>
                  <Typography sx={{ fontSize: "14px" }}>Floor price:</Typography>
                  <Typography sx={{ fontSize: "14px" }}>Best offer:</Typography>
                </Grid>
                <Grid
                  item
                  sx={{ ml: "0.5rem", color: themeType === "light" ? "black" : "white" }}
                >
                  <Typography sx={{ fontSize: "14px" }}>
                    {collection.floorPrice.toFixed(2)} wETH
                  </Typography>
                  <Typography sx={{ fontSize: "14px" }}>
                    {collection.bestOffer || "0.00"} {bestCurrencySymbol}
                  </Typography>
                </Grid>
                <Grid item sx={{ ml: "0.5rem", color: "gray" }}>
                  <Typography sx={{ fontSize: "14px" }}>
                    ~ {formatCurrency(collection.floorPrice * currency?.lastPrice, 2)}
                  </Typography>
                  <Typography sx={{ fontSize: "14px" }}>
                    ~ {formatCurrency(collection.bestOfferUSD || 0, 2)}
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          </Box>
        )}
        {dialogState === DialogState.DETAILS ? (
          <>
            {listings.length === 0 ? (
              <Typography sx={{ textAlign: "center", mt: "30px" }}>
                No items listed
              </Typography>
            ) : (
              <Box className="flex fr ai-c fj-sb" sx={{ mt: "2em" }}>
                <Typography>Currently listed items ({listings.length})</Typography>
                <Typography
                  sx={{ color: "gray", cursor: "pointer" }}
                  onClick={() => handleViewAll(collection.contractAddress)}
                >
                  View all
                </Typography>
              </Box>
            )}
            <Box
              className="flex fr"
              sx={{
                mt: "1em",
                mb: "2em",
                overflow: "auto",
                mx: "-10px",
              }}
            >
              {listings.map((x, index) => {
                const termCurrency = x.term.currencyAddress
                  ? getErc20CurrencyFromAddress(x.term.currencyAddress)
                  : null;

                return (
                  <Box
                    className="flex fc ai-c"
                    key={index}
                    sx={{
                      width: "150px",
                      mx: "10px",
                      borderRadius: "30px",
                      background: themeType === "light" ? "white" : "#1B2023",
                    }}
                    onClick={() =>
                      navigate(
                        `/asset/${x.asset?.assetContractAddress}/${x.asset?.tokenId}`
                      )
                    }
                  >
                    <img
                      src={x.asset.imageUrl || previewNotAvailable}
                      alt="nft-1"
                      style={{
                        width: "150px",
                        height: "150px",
                        background: "gray",
                        borderRadius: "30px",
                        border: `3px solid ${
                          themeType === "light" ? "white" : "#1B2023"
                        }`,
                      }}
                    />
                    {termCurrency ? (
                      <Typography
                        fontSize="16px"
                        sx={{ display: "flex", alignItems: "center", m: "0.5em" }}
                      >
                        <img
                          style={{
                            height: "20px",
                            width: "20px",
                            marginRight: "5px",
                          }}
                          src={termCurrency.icon}
                          alt={`${termCurrency.name} Token Icon`}
                        />
                        {x.term.amount.toFixed(2)}
                      </Typography>
                    ) : (
                      <Typography
                        fontSize="14px"
                        sx={{ textAlign: "center", m: "0.5em" }}
                      >
                        Requesting Offers
                      </Typography>
                    )}
                  </Box>
                );
              })}
            </Box>
            <Button onClick={onMake} variant="contained" sx={customButtonStyle()}>
              Make collection offer
            </Button>
          </>
        ) : dialogState === DialogState.TERMS ? (
          <Box className={`flex fc ${style["makeOfferForm"]}`} sx={{ padding: "1em" }}>
            <Box className="flex fc" sx={{ mb: "1em" }}>
              <Box className="flex fj-sb" sx={{ mb: "0.5em" }}>
                <Typography>Offer amount</Typography>
                <Typography className={style["inputHelper"]}>
                  Balance:{" "}
                  {currencyBalance
                    ? Number(
                        utils.formatUnits(currencyBalance, currency.decimals)
                      ).toFixed(4)
                    : "0.0000"}{" "}
                  {currency.symbol}
                </Typography>
              </Box>
              <Box className={`flex fr ai-c ${style["valueContainer"]}`}>
                <Box
                  className={`flex fr ai-c ${style["leftSide"]}`}
                  sx={{ width: { xs: "100%", sm: "25%" } }}
                >
                  <Select
                    value={currency?.symbol}
                    onChange={handleCurrencyChange}
                    variant="standard"
                    sx={{ background: "transparent", width: "95%" }}
                    className="borderless"
                  >
                    {Object.entries(currencyInfo).map(
                      ([tokenId, currencyDetails]) =>
                        tokenId?.toLowerCase() !== "usdb_address" && (
                          <MenuItem key={tokenId} value={currencyDetails.symbol}>
                            <Box className="flex fr ai-c">
                              <img
                                style={{
                                  height: "28px",
                                  width: "28px",
                                  marginRight: "5px",
                                }}
                                src={currencyDetails.icon}
                                alt={`${currencyDetails.symbol} Token Icon`}
                              />
                              {currencyDetails.symbol}
                            </Box>
                          </MenuItem>
                        )
                    )}
                  </Select>
                </Box>
                <Box className={`flex fr ${style["rightSide"]}`}>
                  <TextField
                    type="number"
                    value={amount}
                    onChange={(e: BaseSyntheticEvent) =>
                      handleAmountChange(e.target.value)
                    }
                    onBlur={() => {
                      if (amount.trim() === "") setAmount("0");
                    }}
                    variant="standard"
                    InputProps={{ disableUnderline: true }}
                  />
                  <Typography className={style["amountField"]}>
                    {!!currency && formatCurrency(+amount * currency?.lastPrice, 2)}
                  </Typography>
                </Box>
              </Box>
            </Box>
            <Box className="flex fc" sx={{ mb: "1em" }}>
              <Typography sx={{ mb: "0.5em" }}>Set loan duration</Typography>
              <Box className={`flex fr ${style["valueContainer"]}`}>
                <Box className={`flex fr ai-c ${style["leftSide"]}`}>Days</Box>
                <Box className={`flex fr fj-fs ${style["rightSide"]}`}>
                  <TextField
                    value={duration}
                    type="number"
                    onChange={handleDurationChange}
                    onBlur={() => {
                      if (duration.trim() === "") setDuration("1");
                    }}
                    variant="standard"
                    InputProps={{ disableUnderline: true }}
                  />
                </Box>
              </Box>
            </Box>
            <Box className="flex fc" sx={{ mb: "1em" }}>
              <Box className="flex fj-sb" sx={{ mb: "0.5em" }}>
                <Typography>Set repayment APR</Typography>
                <Typography className={style["inputHelper"]}>
                  Repayment amount:
                </Typography>
              </Box>
              <Box className={`flex fr ${style["valueContainer"]}`}>
                <Box
                  className={`flex fr ai-c ${style["leftSide"]}`}
                  sx={{ color: "default" }}
                >
                  APR
                </Box>
                <Box className={`flex fr ${style["rightSide"]}`}>
                  <Box className="flex fr" component="div">
                    <TextField
                      value={apr}
                      type="number"
                      onChange={handleAprChange}
                      onBlur={() => {
                        if (apr.trim() === "") setApr("0");
                      }}
                      variant="standard"
                      InputProps={{ disableUnderline: true }}
                    />
                  </Box>
                  <Typography
                    className={`flex ai-c ${style["amountField"]}`}
                    sx={{
                      textOverflow: "ellipsis",
                      overflow: "hidden",
                      width: "150px",
                      paddingLeft: "10px",
                      marginRight: "auto",
                    }}
                  >
                    {formatCurrency(repaymentAmount * currency.lastPrice, 2)}
                  </Typography>
                </Box>
              </Box>
            </Box>
            <Box className="flex fc" sx={{ mb: "2em" }}>
              <Box className="flex fj-sb" sx={{ mb: "0.5em" }}>
                <Typography>Offer expiry</Typography>
              </Box>
              <Box className="flex fr fj-sb">
                <Box className={style["valueContainer"]} sx={{ width: "35%" }}>
                  <Select
                    variant="standard"
                    value={`${expiry.value}`}
                    onChange={handleExpiryChange}
                    sx={{ background: "transparent", width: "100%" }}
                    className={style["borderless"]}
                  >
                    {defaultExpiries.map(({ title, value }) => (
                      <MenuItem key={title} value={`${value}`}>
                        {title}
                      </MenuItem>
                    ))}
                  </Select>
                </Box>
                <Box
                  className={`flex fr ai-c fj-sb ${style["valueContainer"]}`}
                  sx={{ width: "60%" }}
                >
                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <MobileDateTimePicker
                      renderInput={renderExpiryPicker}
                      hideTabs
                      disablePast
                      closeOnSelect
                      minutesStep={5}
                      ampm={false}
                      ampmInClock={false}
                      value={format(expireTime, "d MMM y HH:mm")}
                      inputFormat="d MMM y HH:mm"
                      onChange={(newValue) => {
                        if (newValue) {
                          setExpireTime(new Date(newValue));
                          setExpiry(defaultExpiries[defaultExpiries.length - 1]);
                        }
                      }}
                    />
                  </LocalizationProvider>
                </Box>
              </Box>
            </Box>
            <Button
              variant="contained"
              onClick={onMake}
              disabled={
                +duration < 1 ||
                +amount <= 0 ||
                +apr === 0 ||
                Date.now() >= expireTime.getTime() ||
                !currencyBalance ||
                decimalAdjustedAmount
                  .add(platformFeeAmtGwei)
                  .mul(count)
                  .gt(currencyBalance)
              }
            >
              {coffer ? "Update" : "Make collection offer"}
            </Button>
          </Box>
        ) : (
          <>
            <Typography>How many offers would you like to place?</Typography>
            <Box
              sx={{
                borderRadius: "1em",
                background: "#7E9AA910",
                p: "1em",
                my: "1rem",
              }}
            >
              <TextField
                type="number"
                value={count}
                onChange={(e: BaseSyntheticEvent) =>
                  setCount(
                    e.target.value.trim().length === 0 || Number(e.target.value) < 0
                      ? "0"
                      : Number(e.target.value).toString()
                  )
                }
                variant="standard"
                InputProps={{ disableUnderline: true }}
              />
            </Box>
            <Box
              sx={{
                borderRadius: "1em",
                boxShadow: "0 0 10px #7e9aa92b",
                background: themeType === "light" ? "white" : "#7e9aa92b",
                p: "10px",
                px: "30px",
              }}
            >
              <Typography sx={{ my: "1em", fontSize: "18px", fontWeight: "bold" }}>
                Offer overview
              </Typography>
              <Box className="flex ai-c fj-sb" sx={{ my: "5px" }}>
                <Typography>Offer amount:</Typography>
                <Typography className="flex ai-c">
                  <img
                    style={{
                      height: "20px",
                      width: "20px",
                      marginRight: "5px",
                    }}
                    src={currencyInfo[currency.tokenId].icon}
                    alt={`${currency.name} Token Icon`}
                  />
                  <Tooltip title={`~${formatCurrency(+amount * currency?.lastPrice, 2)}`}>
                    <Typography>{amount}</Typography>
                  </Tooltip>
                </Typography>
              </Box>
              <Box className="flex ai-c fj-sb" sx={{ my: "5px" }}>
                <Typography>Loan APR:</Typography>
                <Typography>{parseFloat(apr).toFixed(2)}%</Typography>
              </Box>
              <Box className="flex ai-c fj-sb" sx={{ my: "5px" }}>
                <Typography>Loan duration:</Typography>
                <Typography>{duration} days</Typography>
              </Box>
              <Box className="flex ai-c fj-sb" sx={{ my: "5px" }}>
                <Typography>Offer expiry:</Typography>
                <Typography>{format(expireTime, "d MMM y HH:mm")}</Typography>
              </Box>
              <Box
                sx={{ height: "1px", px: "10px", my: "15px", background: "#3F3F3F10" }}
              />
              <Box className="flex ai-c fj-sb" sx={{ mb: "10px" }}>
                <Typography sx={{ fontSize: "20px" }}>Total value:</Typography>
                <Typography className="flex ai-c" sx={{ fontSize: "20px" }}>
                  <img
                    style={{
                      height: "20px",
                      width: "20px",
                      marginRight: "5px",
                    }}
                    src={currencyInfo[currency.tokenId].icon}
                    alt={`${currency.name} Token Icon`}
                  />
                  <Tooltip
                    title={`~${formatCurrency(
                      +amount * +count * currency?.lastPrice,
                      2
                    )}`}
                  >
                    <Typography>
                      {(parseFloat(amount) * parseFloat(count)).toFixed(2)}
                    </Typography>
                  </Tooltip>
                </Typography>
              </Box>
            </Box>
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
              <InfoOutlined fontSize="small" sx={{ mr: "5px" }} /> There is a platform fee
              on all loans made
            </Box>
            {isPending ? (
              <Button variant="contained" disabled>
                <CircularProgress size={"1.75em"} />
              </Button>
            ) : insufficientAllowance ? (
              <Button variant="contained" onClick={handleRequestAllowance}>
                Approve {currency.symbol}
              </Button>
            ) : (
              <Button
                disabled={
                  +count <= 0 ||
                  !currencyBalance ||
                  decimalAdjustedAmount
                    .add(platformFeeAmtGwei)
                    .mul(count)
                    .gt(currencyBalance)
                }
                variant="contained"
                onClick={handleMakeOffer}
              >
                Make collection offer
              </Button>
            )}
          </>
        )}
      </Box>
    </Dialog>
  );
};

export default MakeCOffer;
