/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { BigNumber } from "ethers";
import { format } from "date-fns";
import {
  checkErc20Allowance,
  checkNftPermission,
  requestNftPermission,
  useWeb3Context,
  loadPlatformFee,
  loadErc20Balance,
  selectErc20BalanceByAddress,
  selectErc20AllowanceByAddress,
  getLendingAddressConfig,
} from "@fantohm/shared-web3";
import { useDispatch, useSelector } from "react-redux";
import { formatCurrency } from "@fantohm/shared-helpers";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Button, CircularProgress, TextField, Typography } from "@mui/material";
import {
  Asset,
  AssetStatus,
  COffer,
  ListingStatus,
  Loan,
  LoanStatus,
} from "../../types/backend-types";
import { AppDispatch, RootState } from "../../store";
import { addAlert } from "../../store/reducers/app-slice";
import { contractCreateCOffer } from "../../store/reducers/loan-slice";
import { selectNftPermFromAsset } from "../../store/selectors/wallet-selectors";
import { selectCurrencyById } from "../../store/selectors/currency-selectors";
import {
  getBigNumberAmount,
  getErc20CurrencyFromAddress,
} from "../../helpers/erc20Currency";
import {
  backendApi,
  useCreateLoanMutation,
  useResetPartialLoanMutation,
  useDeleteListingMutation,
  useGetListingsQuery,
} from "../../api/backend-api";
import { desiredNetworkId } from "../../constants/network";
import { useTermDetails } from "../../hooks/use-term-details";
import style from "./accept-offer-form.module.scss";

export interface AcceptOfferFormProps {
  asset: Asset;
  coffer: COffer;
  onClose: () => void;
}

export const AcceptOfferForm = ({
  asset,
  coffer,
  onClose,
}: AcceptOfferFormProps): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const { address, chainId, provider } = useWeb3Context();

  const { data: listings } = useGetListingsQuery({
    skip: 0,
    take: 1,
    contractAddresses: [asset.assetContractAddress],
    tokenIds: [asset.tokenId],
    status: ListingStatus.Pending,
    sortQuery: "asset_listing.createdAt:DESC",
  });
  const pendingListingId = useMemo(
    () => ((listings || []).length > 0 ? listings![0].id : ""),
    [listings]
  );

  const [isPending, setIsPending] = useState(false);

  const [createLoan, { isLoading: isCreatingLoan, reset: resetCreateLoan }] =
    useCreateLoanMutation();
  const [deleteListing] = useDeleteListingMutation();
  const [resetPartialLoan] = useResetPartialLoanMutation();
  const { user } = useSelector((state: RootState) => state.backend);
  const cofferAmount = getBigNumberAmount(
    coffer.term.currencyAddress,
    coffer.term.amount
  );
  const currencyDetails = getErc20CurrencyFromAddress(coffer.term.currencyAddress);
  const { interestAmount } = useTermDetails(coffer.term);

  // currency info
  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, currencyDetails.tokenId)
  );

  const currencyBalance = useSelector((state: RootState) =>
    selectErc20BalanceByAddress(state, {
      walletAddress: coffer.lender.address,
      currencyAddress: currency?.currentAddress || "",
    })
  );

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

  // nft permission status updates from state
  const { checkPermStatus, requestPermStatus } = useSelector(
    (state: RootState) => state.wallet
  );
  // select perm status for this asset from state
  const hasPermission = useSelector((state: RootState) =>
    selectNftPermFromAsset(state, asset)
  );

  const { platformFees, checkErc20AllowanceStatus } = useSelector(
    (state: RootState) => state.wallet
  );

  const platformFeeAmtGwei: BigNumber = useMemo(() => {
    if (!platformFees[currency?.currentAddress]) return BigNumber.from(0);
    return BigNumber.from(platformFees[currency?.currentAddress])
      .mul(cofferAmount)
      .div(10000);
  }, [currency?.currentAddress, platformFees]);

  const erc20Allowance = useSelector((state: RootState) =>
    selectErc20AllowanceByAddress(state, {
      walletAddress: coffer.lender.address,
      erc20TokenAddress: currency?.currentAddress || "",
    })
  );

  const insufficientBalance = useMemo(() => {
    return (
      currencyBalance &&
      platformFeeAmtGwei &&
      currencyBalance.lt(cofferAmount.add(platformFeeAmtGwei))
    );
  }, [currencyBalance, platformFeeAmtGwei]);

  const insufficientAllowance = useMemo(() => {
    return (
      erc20Allowance &&
      platformFeeAmtGwei &&
      erc20Allowance.lt(cofferAmount.add(platformFeeAmtGwei))
    );
  }, [platformFeeAmtGwei, erc20Allowance]);

  // check to see if we have an approval for the amount required for this txn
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
    if (
      !isCreatingLoan &&
      checkPermStatus !== "loading" &&
      requestPermStatus !== "loading" &&
      checkErc20AllowanceStatus !== "loading"
    ) {
      setIsPending(false);
    } else {
      setIsPending(true);
    }
  }, [checkPermStatus, requestPermStatus, checkErc20AllowanceStatus]);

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
  const handlePermissionRequest = useCallback(() => {
    if (chainId && address && asset.assetContractAddress && provider) {
      setIsPending(true);
      dispatch(
        requestNftPermission({
          networkId: chainId,
          provider,
          walletAddress: address,
          assetAddress: asset.assetContractAddress,
          tokenId: asset.tokenId,
        })
      );
    } else {
      console.warn("unable to process permission request");
    }
  }, [chainId, address, asset.assetContractAddress]);

  // check the contract to see if we have perms already
  useEffect(() => {
    if (chainId && address && asset.assetContractAddress && provider && isOwner) {
      dispatch(
        checkNftPermission({
          networkId: chainId,
          provider,
          walletAddress: address,
          assetAddress: asset.assetContractAddress,
          tokenId: asset.tokenId,
        })
      );
    }
  }, [chainId, address, asset.assetContractAddress]);

  const isOwner = useMemo(() => {
    return address?.toLowerCase() === asset?.owner?.address?.toLowerCase();
  }, [asset, address]);

  const handleAcceptOffer = async () => {
    if (!provider || !chainId) return;

    const lendingContractAddress =
      getLendingAddressConfig(desiredNetworkId).currentVersion;
    setIsPending(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let createLoanResult: any;
    try {
      const loan: Loan = {
        lender: coffer.lender,
        borrower: user,
        assetListing: {
          borrower: asset.owner,
          term: coffer.term,
          status: ListingStatus.Completed,
          asset: { ...asset, status: AssetStatus.Locked },
        },
        lendingContractAddress,
        term: coffer.term,
        coffer,
        status: LoanStatus.Active,
      };
      createLoanResult = await createLoan(loan);
      if (!createLoanResult || (createLoanResult && createLoanResult?.error)) {
        if (createLoanResult?.error?.status === 403)
          dispatch(addAlert({ message: "Invalid signature", severity: "error" }));
        else
          dispatch(
            addAlert({
              message: createLoanResult?.error?.data.message,
              severity: "error",
            })
          );
        return;
      }
      const result = await dispatch(
        contractCreateCOffer({
          coffer,
          asset,
          borrower: user,
          lendingContractAddress,
          provider,
          networkId: desiredNetworkId,
        })
      ).unwrap();
      if (!result) {
        deleteListing(pendingListingId);
        resetCreateLoan();
        resetPartialLoan(createLoanResult?.data?.id || "");
        return; //todo: throw nice error
      }
      loan.contractLoanId = result as number;
      // give the backend just a second
      // todo: use pub sub to allow the server to tell us when it's ready
      await setTimeout(() => {
        /*wait one tick*/
        // invalidate the loan cache, so we can pull new loan data
        dispatch(backendApi.util.invalidateTags(["Loan", "Asset", "Listing"]));
      }, 1000);

      dispatch(addAlert({ message: "Accepted collection offer successfully." }));
    } catch (e) {
      if (createLoanResult?.data) resetPartialLoan(createLoanResult?.data?.id || "");
    } finally {
      onClose();
      setIsPending(false);
    }
  };

  return (
    <Box className={`flex fc ${style["makeOfferForm"]}`} sx={{ padding: "1em" }}>
      <Box className="flex fc" sx={{ mb: "2em" }}>
        <Typography sx={{ mb: "0.5em" }}>Borrow amount</Typography>
        <Box className={`flex fr ai-c ${style["valueContainer"]}`}>
          <Box className={`flex fr ai-c ${style["leftSide"]}`}>
            <Box className="flex fr ai-c">
              <img
                style={{ height: "28px", width: "28px", marginRight: "5px" }}
                src={currencyDetails.icon}
                alt={`${currency.name} Token Icon`}
              />
              {currency.symbol}
            </Box>
          </Box>
          <Box className={`flex fr ${style["rightSide"]}`}>
            <TextField
              type="number"
              value={coffer.term.amount}
              variant="standard"
              InputProps={{ disableUnderline: true }}
              disabled
            />
            <Typography className={style["amountField"]}>
              {formatCurrency(Number(coffer.term.usdPrice), 2)}
            </Typography>
          </Box>
        </Box>
      </Box>
      <Box className="flex fc" sx={{ mb: "2em" }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            mb: "0.5em",
          }}
        >
          <Typography>Loan duration</Typography>
          <Typography fontSize="14px">Repayment due:</Typography>
        </Box>

        <Box className={`flex fr ${style["valueContainer"]}`}>
          <Box className={`flex fr ai-c ${style["leftSide"]}`}>Days</Box>
          <Box className={`flex fr fj-fs ${style["rightSide"]}`}>
            <TextField
              value={coffer.term.duration}
              type="number"
              variant="standard"
              InputProps={{ disableUnderline: true }}
              disabled
            />
            <Typography
              className={`flex flex-1 ai-c ${style["amountField"]}`}
              sx={{
                display: { sm: "flex", xs: "none" },
                textOverflow: "ellipsis",
                overflow: "hidden",
                color: "#aaaaaa",
                width: "150px",
                paddingLeft: "10px",
                marginRight: "auto",
              }}
            >
              {format(
                new Date(new Date().getTime() + coffer.term.duration * 86400 * 1000),
                "dd MMMM y"
              )}
            </Typography>
            <Typography
              className={`flex flex ai-c ${style["amountField"]}`}
              sx={{
                display: { xs: "flex", sm: "none" },
                textOverflow: "ellipsis",
                overflow: "hidden",
                color: "#aaaaaa",
                width: "150px",
                paddingLeft: "10px",
                marginRight: "auto",
              }}
            >
              {format(
                new Date(new Date().getTime() + coffer.term.duration * 86400 * 1000),
                "dd/MM/y"
              )}
            </Typography>
          </Box>
        </Box>
      </Box>
      <Box className="flex fc" sx={{ mb: "2em" }}>
        <Box className="flex fj-sb" sx={{ mb: "0.5em" }}>
          <Typography>Repayment APR</Typography>
          <Typography fontSize="14px">Repayment amount:</Typography>
        </Box>

        <Box className={`flex fr ${style["valueContainer"]}`}>
          <Box className={`flex fr ai-c ${style["leftSide"]}`}>APR</Box>
          <Box className={`flex fr ${style["rightSide"]}`}>
            <Box className="flex fr" component="div">
              <TextField
                value={coffer.term.apr}
                type="number"
                variant="standard"
                InputProps={{ disableUnderline: true }}
                disabled
              />
            </Box>
            <Typography
              className={`flex ai-c ${style["amountField"]}`}
              sx={{
                textOverflow: "ellipsis",
                overflow: "hidden",
                color: "#aaaaaa",
                width: "150px",
                paddingLeft: "10px",
                marginRight: "auto",
              }}
            >
              {formatCurrency(interestAmount * currency?.lastPrice, 2)}
            </Typography>
          </Box>
        </Box>
      </Box>
      {isPending ? (
        <Button variant="contained" disabled>
          <CircularProgress size={"1.75em"} />
        </Button>
      ) : (
        isOwner &&
        (!hasPermission ? (
          <Button variant="contained" onClick={handlePermissionRequest}>
            Allow Liqd to Access your NFT
          </Button>
        ) : insufficientBalance || insufficientAllowance ? (
          <Button variant="contained" disabled={true}>
            Insufficient funds or allowance from lender
          </Button>
        ) : (
          <Button variant="contained" onClick={handleAcceptOffer}>
            Accept offer
          </Button>
        ))
      )}
    </Box>
  );
};

export default AcceptOfferForm;
