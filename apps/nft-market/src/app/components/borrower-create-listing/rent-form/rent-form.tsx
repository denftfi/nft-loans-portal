import {
  checkErc20Allowance,
  checkNftPermission,
  erc165Abi,
  ercType,
  getLiqdRentalVaultAddress,
  loadPlatformFee,
  requestNftPermission,
  selectErc20AllowanceByAddress,
  TokenType,
  useWeb3Context,
} from "@fantohm/shared-web3";
import { formatCurrency } from "@fantohm/shared-helpers";
import {
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Select,
  SelectChangeEvent,
  TextField,
  Typography,
} from "@mui/material";
import { AppDispatch, RootState } from "../../../store";
import { BaseSyntheticEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import style from "./rent-form.module.scss";
import {
  Asset,
  AssetStatus,
  AssetType,
  CreateRentalRequest,
  RentalRequest,
  RentalRequestType,
} from "../../../types/backend-types";
import { selectNftPermToContract } from "../../../store/selectors/wallet-selectors";
import { signRentalRequestFromLender } from "../../../helpers/signatures";
import { addAlert } from "../../../store/reducers/app-slice";
import {
  currencyInfo,
  Erc20Currency,
  getSymbolFromAddress,
} from "../../../helpers/erc20Currency";
import { desiredNetworkId } from "../../../constants/network";
import {
  selectCurrencies,
  selectCurrencyById,
} from "../../../store/selectors/currency-selectors";
import { loadCurrencyFromId } from "../../../store/reducers/currency-slice";
import {
  createRentalRequest,
  removeRentalRequest,
  updateRentalRequestTerms,
} from "../../../store/reducers/rental-request-slice";
import { ethers } from "ethers";

export interface RentFormProps {
  type: "offer" | "borrow";
  asset: Asset;
  onClose: (value: boolean) => void;
  request?: RentalRequest | undefined;
}

export type TermTypes = {
  [key: string]: number;
};

export const termTypes: TermTypes = {
  days: 1,
  weeks: 7,
  months: 30,
};

const MAX_DAILY_PRICE = 1000000;

export const RentForm = (props: RentFormProps): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const { address, chainId, provider } = useWeb3Context();
  const liqdRentalVaultAddress =
    getLiqdRentalVaultAddress(desiredNetworkId).currentVersion;
  const currentTerm = props.request;
  const currencies = useSelector((state: RootState) => selectCurrencies(state));

  // primary form pending state
  const [isPending, setIsPending] = useState(false);

  const [selectedCurrency, setSelectedCurrency] = useState(
    currentTerm ? getSymbolFromAddress(currentTerm?.payCurrency || "") : "wETH"
  );

  // currency info
  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, `${selectedCurrency.toUpperCase()}_ADDRESS`)
  );

  useEffect(() => {
    dispatch(loadCurrencyFromId(`${selectedCurrency.toUpperCase()}_ADDRESS`));
  }, [selectedCurrency]);

  // primary term variables
  const [amount, setAmount] = useState(
    currentTerm?.payAmount
      ? ethers.utils.formatUnits(
          Number(currentTerm.payAmount).toLocaleString("fullwide", {
            useGrouping: false,
          }),
          currency.decimals
        )
      : "1"
  );

  // select logged in user
  const { user } = useSelector((state: RootState) => state.backend);

  // nft permission status updates from state
  const {
    checkPermStatus,
    requestPermStatus,
    checkErc20AllowanceStatus,
    requestErc20AllowanceStatus,
  } = useSelector((state: RootState) => state.wallet);

  // select perm status for this asset from state
  const hasPermission = useSelector((state: RootState) =>
    selectNftPermToContract(state, {
      asset: props.asset,
      contractAddress: liqdRentalVaultAddress,
    })
  );

  // select the USDB allowance provided to lending contract for this address
  const erc20Allowance = useSelector((state: RootState) =>
    selectErc20AllowanceByAddress(state, {
      walletAddress: address,
      erc20TokenAddress: currency?.currentAddress || "",
      contractAddress: liqdRentalVaultAddress,
    })
  );

  // when a user connects their wallet login to the backend api
  useEffect(() => {
    if (provider && address && currency && currency?.currentAddress) {
      dispatch(
        loadPlatformFee({
          networkId: desiredNetworkId,
          address,
          currencyAddress: currency?.currentAddress,
          contractAddress: liqdRentalVaultAddress,
        })
      );
    }
  }, [provider, address, currency?.currentAddress]);

  // request permission to access the NFT from the contract
  const handlePermissionRequest = useCallback(() => {
    if (chainId && address && props.asset.assetContractAddress && provider) {
      setIsPending(true);
      dispatch(
        requestNftPermission({
          networkId: chainId,
          provider,
          walletAddress: address,
          assetAddress: props.asset.assetContractAddress,
          tokenId: props.asset.tokenId,
          contractAddress: liqdRentalVaultAddress,
        })
      );
    } else {
      console.warn("unable to process permission request");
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
          contractAddress: liqdRentalVaultAddress,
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
          lendingContractAddress: liqdRentalVaultAddress,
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

  const amountGwei = useMemo(() => {
    const [integerPart, decimalPart] = amount.split(".");
    if (
      currency?.decimals &&
      decimalPart?.length &&
      decimalPart?.length > currency?.decimals
    ) {
      return ethers.utils.parseUnits(
        integerPart + "." + decimalPart.substring(0, currency?.decimals),
        currency?.decimals
      );
    } else {
      return ethers.utils.parseUnits(amount.toString() || "0", currency?.decimals);
    }
  }, [amount, currency.symbol]);

  const handleCreateListing = async () => {
    if (!provider || !chainId) return;
    // send listing data to backend
    let asset: Asset;
    if (props.asset.status === AssetStatus.New) {
      asset = { ...props.asset, owner: user };
    } else {
      asset = { ...props.asset, status: AssetStatus.Listed };
    }

    const nftContract = new ethers.Contract(asset.assetContractAddress, erc165Abi);
    const tokenType = await ercType(nftContract);
    const expirationAt = new Date(Date.now() + 86400 * 1000 * 365);
    // const message =
    //   "Please sign this transaction to post your NFT as collateral. This won't incur a gas fee.";
    const term: CreateRentalRequest = {
      lender: user,
      collection: asset.assetContractAddress,
      tokenId: asset.tokenId,
      nftType:
        tokenType === TokenType.ERC721
          ? AssetType.ERC721
          : tokenType === TokenType.ERC1155
          ? AssetType.ERC1155
          : AssetType.CryptoPunk,
      type: RentalRequestType.TokenRequestByLender,
      payCurrency: currency?.currentAddress,
      payAmount: amountGwei.toString(),
      rentalDuration: 0,
      expireAt: new Date(Math.floor(expirationAt.getTime() / 1000) * 1000).toISOString(),
      rentalCreatedAt: new Date(
        Math.floor(new Date().getTime() / 1000) * 1000
      ).toISOString(),
      borrowerSignature: "",
      lenderSignature: "",
    };

    try {
      setIsPending(true);
      term.lenderSignature = await signRentalRequestFromLender(provider, term, dispatch);
      if (!term.lenderSignature || term.lenderSignature === "") {
        props.onClose(true);
        return;
      }

      const result: any = await dispatch(createRentalRequest(term)).unwrap();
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
        dispatch(addAlert({ message: "This asset is listed for rental." }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
      props.onClose(true);
      window.location.search = "?rental-debug=true";
    }
    return;
  };

  const handleRemoveListing = async () => {
    if (!provider || !chainId || !props.request) return;

    try {
      setIsPending(true);
      const result: any = await dispatch(removeRentalRequest(props.request.id)).unwrap();
      if (result?.response) {
        if (result?.response?.status === 403) {
          dispatch(
            addAlert({
              message:
                "Failed to unlist this asset because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(
            addAlert({ message: result?.response?.data.message, severity: "error" })
          );
        }
      } else {
        dispatch(addAlert({ message: "This asset is unlisted." }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
      props.onClose(true);
      window.location.reload();
    }
    return;
  };

  const handleUpdateListing = async () => {
    if (!provider || !chainId || !props.request) return;
    // send listing data to backend
    let asset: Asset;
    if (props.asset.status === AssetStatus.New) {
      asset = { ...props.asset, owner: user };
    } else {
      asset = { ...props.asset, status: AssetStatus.Listed };
    }

    const nftContract = new ethers.Contract(asset.assetContractAddress, erc165Abi);
    const tokenType = await ercType(nftContract);
    const expirationAt = new Date(Date.now() + 86400 * 1000 * 7);
    // const message =
    //   "Please sign this transaction to post your NFT as collateral. This won't incur a gas fee.";
    const term: CreateRentalRequest = {
      id: props.request.id,
      lender: user,
      collection: asset.assetContractAddress,
      tokenId: asset.tokenId,
      nftType:
        tokenType === TokenType.ERC721
          ? AssetType.ERC721
          : tokenType === TokenType.ERC1155
          ? AssetType.ERC1155
          : AssetType.CryptoPunk,
      type: RentalRequestType.TokenRequestByLender,
      payCurrency: currency?.currentAddress,
      payAmount: amountGwei.toString(),
      rentalDuration: 0,
      expireAt: new Date(Math.floor(expirationAt.getTime() / 1000) * 1000).toISOString(),
      rentalCreatedAt: new Date(
        Math.floor(new Date().getTime() / 1000) * 1000
      ).toISOString(),
      borrowerSignature: "",
      lenderSignature: "",
    };

    try {
      setIsPending(true);
      term.lenderSignature = await signRentalRequestFromLender(provider, term, dispatch);
      if (!term.lenderSignature || term.lenderSignature === "") {
        props.onClose(true);
        return;
      }

      const result: any = await dispatch(updateRentalRequestTerms(term)).unwrap();
      if (result?.response) {
        if (result?.response?.status === 403) {
          dispatch(
            addAlert({
              message:
                "Failed to update terms because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(
            addAlert({ message: result?.response?.data.message, severity: "error" })
          );
        }
      } else {
        dispatch(addAlert({ message: "This asset rental terms updated." }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
      props.onClose(true);
      window.location.search = "?rental-debug=true";
    }
  };

  const handleAmountChange = (newAmount: string) => {
    if (!/^-?\d+(?:[.,]\d*?)?$/.test(newAmount)) {
      newAmount = "0";
    } else {
      const [integerPart, decimalPart] = newAmount.replace(/-/g, "").split(".");
      if (currency?.decimals && decimalPart?.length) {
        newAmount =
          integerPart.toString() + "." + decimalPart.substring(0, currency?.decimals);
      } else {
        newAmount = ethers.BigNumber.from(integerPart.toString() || "0").toString();
      }
    }

    setAmount(newAmount);
  };

  useEffect(() => {
    if (!currency) {
      return;
    }
    const match: [string, Erc20Currency] | undefined = Object.entries(currencies).find(
      ([, entryCurrency]) =>
        entryCurrency.currentAddress?.toLowerCase() ===
        currentTerm?.payCurrency?.toLowerCase()
    );
    const currentCurrencyPrice = match ? match[1]?.lastPrice : 1;
    if (
      currency.currentAddress?.toLowerCase() === currentTerm?.payCurrency?.toLowerCase()
    ) {
      handleAmountChange(
        (
          (Number(
            ethers.utils.formatUnits(
              Number(currentTerm.payAmount).toLocaleString("fullwide", {
                useGrouping: false,
              }),
              currency.decimals
            )
          ) *
            currentCurrencyPrice) /
          currency.lastPrice
        ).toString()
      );
    }
  }, [currency]);

  const handleCurrencyChange = (event: SelectChangeEvent<string>) => {
    setSelectedCurrency(event.target.value);
  };

  const costTooHigh = Number(amount) * currency?.lastPrice > MAX_DAILY_PRICE;

  return (
    <Box className={`flex fc ${style["makeOfferForm"]}`} sx={{ padding: "1em" }}>
      <Box className="flex fc">
        <Typography>Daily cost to rent</Typography>
        <Box
          className={`flex fr ai-c ${style["valueContainer"]}`}
          sx={{
            mt: "1em",
            mb: "2em",
            border: "1px solid rgba(126,154,169,0.10196078431372549)",
            borderRadius: "10px",
          }}
        >
          <Box className={`flex fr ai-c ${style["leftSide"]}`}>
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
          <Box className={`flex fr ${style["rightSide"]}`}>
            <TextField
              type="number"
              value={amount}
              onChange={(e: BaseSyntheticEvent) => handleAmountChange(e.target.value)}
              variant="standard"
              InputProps={{
                disableUnderline: true,
              }}
            />
            <Typography className={style["amountField"]}>
              {!costTooHigh && (
                <>
                  ~{!!currency && formatCurrency(Number(amount) * currency?.lastPrice, 2)}
                </>
              )}
              {costTooHigh && <>Daily cost too high</>}
            </Typography>
          </Box>
        </Box>
      </Box>
      {(!props.request || !hasPermission) && (
        <Button
          variant="contained"
          onClick={handlePermissionRequest}
          disabled={
            !amount || Number(amount) === 0 || hasPermission || isPending || costTooHigh
          }
          sx={{ mb: "10px" }}
        >
          {isPending && !hasPermission ? (
            <CircularProgress size={"1.75em"} />
          ) : (
            "Approve NFT access"
          )}
        </Button>
      )}
      {!props.request && (
        <Button
          variant="contained"
          onClick={handleCreateListing}
          disabled={
            !amount || Number(amount) === 0 || !hasPermission || isPending || costTooHigh
          }
          sx={{ mb: "10px" }}
        >
          List for rent
        </Button>
      )}
      {props.request && (
        <Button
          variant="contained"
          onClick={handleUpdateListing}
          disabled={
            !amount || Number(amount) === 0 || !hasPermission || isPending || costTooHigh
          }
          sx={{ mb: "10px" }}
        >
          Update terms
        </Button>
      )}
      {props.request && (
        <Button
          variant="contained"
          onClick={handleRemoveListing}
          disabled={!amount || Number(amount) === 0 || !hasPermission || isPending}
          sx={{
            mb: "10px",
            border: "none",
            background: "rgba(0, 0, 0, 0.25)",
            color: "#696C80",
            ":hover": {
              color: "white",
            },
          }}
        >
          Remove listing
        </Button>
      )}
      <Button variant="text" onClick={() => props.onClose(true)} disabled={isPending}>
        Cancel
      </Button>
    </Box>
  );
};

export default RentForm;
