import { useWeb3Context } from "@fantohm/shared-web3";
import {
  Box,
  Button,
  CircularProgress,
  Container,
  LinearProgress,
  Paper,
  SxProps,
  Theme,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useUpdateLoanStatusMutation } from "../../api/backend-api";
import { desiredNetworkId } from "../../constants/network";
import store, { RootState } from "../../store";
import { loadCurrencyFromAddress } from "../../store/reducers/currency-slice";
import {
  forecloseLoan,
  LoanDetails,
  getLoanDetailsFromContract,
} from "../../store/reducers/loan-slice";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import { Asset, Loan } from "../../types/backend-types";
import style from "./lender-loan-details.module.scss";
import { EtherAmountText } from "../borrower-listing-details/borrower-listing-details";

export interface LenderLoanDetailsProps {
  loan: Loan;
  asset: Asset;
  sx: SxProps<Theme>;
}

type AppDispatch = typeof store.dispatch;

export function LenderLoanDetails({ loan, asset, sx }: LenderLoanDetailsProps) {
  const dispatch: AppDispatch = useDispatch();
  const { provider } = useWeb3Context();
  const [isPending, setIsPending] = useState(false);
  const [loanDetails, setLoanDetails] = useState<LoanDetails>({} as LoanDetails);
  // select logged in user
  const { user } = useSelector((state: RootState) => state.backend);

  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, loan.term.currencyAddress)
  );

  useEffect(() => {
    dispatch(loadCurrencyFromAddress(loan.term.currencyAddress));
  }, []);

  const [updateLoanStatus] = useUpdateLoanStatusMutation();

  useEffect(() => {
    if (!loan || loan.contractLoanId == null || !provider) {
      return;
    }
    dispatch(
      getLoanDetailsFromContract({
        loan,
        networkId: desiredNetworkId,
        provider,
      })
    )
      .unwrap()
      .then((loanDetails: LoanDetails) => setLoanDetails(loanDetails));
  }, [loan]);

  const handleForecloseLoan = useCallback(async () => {
    if (loan.contractLoanId == null || !provider) {
      console.warn("Missing provider");
      return;
    }
    setIsPending(true);
    try {
      const forecloseLoanResult = await dispatch(
        forecloseLoan({
          loan,
          provider,
          networkId: desiredNetworkId,
        })
      ).unwrap();
      if (!forecloseLoanResult) {
        return; //todo: throw nice error
      }
      const updateStatusResponse = await updateLoanStatus({
        loanId: forecloseLoanResult,
        lendingContractAddress: loan.lendingContractAddress ?? "",
      }).unwrap();
      console.log(updateStatusResponse.loanId);
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
    }
  }, [loan, provider]);

  const canClaim = useMemo(() => {
    return loanDetails.endTime < Date.now() / 1000;
  }, [loanDetails]);

  const getLoanExpires = () => {
    if (loan && loan.term && loanDetails) {
      if (canClaim) {
        return "Overdue";
      }
      const duration = loan.term.duration * 24 * 60 * 60;
      const passedDays = Math.floor(
        (duration - Math.max(loanDetails.endTime - Date.now() / 1000, 0)) / (24 * 60 * 60)
      );

      return Math.max(passedDays, 0) + " / " + loan.term.duration + " days";
    }
    return "";
  };

  const getLoanProgress = () => {
    if (loan && loan.term && loanDetails) {
      const duration = loan.term.duration * 24 * 60 * 60;
      return (
        ((duration - Math.max(loanDetails.endTime - Date.now() / 1000, 0)) * 100) /
        duration
      );
    }

    return 0;
  };

  if (!loan || !loan.term || !loanDetails.amountDue) {
    return <Box className="flex fr fj-c"></Box>;
  }
  return (
    <Container sx={sx}>
      <Paper>
        <Box className="flex fr fj-sa fw">
          <Box className="flex fc">
            <Typography className={style["label"]}>Loan amount</Typography>
            <Typography
              className={`${style["data"]}`}
              sx={{ display: "flex", alignItems: "center" }}
            >
              <img
                src={currency.icon}
                style={{ width: "20px", height: "20px", marginRight: "7px" }}
                alt=""
              />
              <EtherAmountText
                amount={loan.term.amount}
                decimals={currency?.decimals || 18}
                title={
                  !!currency &&
                  currency?.lastPrice &&
                  "~" &&
                  (loan.term.amount * currency?.lastPrice).toLocaleString("en-US", {
                    style: "currency",
                    currency: "USD",
                  })
                }
              ></EtherAmountText>
            </Typography>
          </Box>
          <Box className="flex fc">
            <Typography className={style["label"]}>Total repayment</Typography>
            <Typography
              className={`${style["data"]} ${style["primary"]}`}
              sx={{ display: "flex", alignItems: "center" }}
            >
              <img
                src={currency.icon}
                style={{ width: "20px", height: "20px", marginRight: "7px" }}
                alt=""
              />
              <EtherAmountText
                amount={loanDetails.amountDue}
                decimals={currency?.decimals || 18}
                title={
                  !!currency &&
                  currency?.lastPrice &&
                  "~" &&
                  (loanDetails.amountDue * currency?.lastPrice).toLocaleString("en-US", {
                    style: "currency",
                    currency: "USD",
                  })
                }
              ></EtherAmountText>
            </Typography>
          </Box>
          <Box className="flex fc">
            <Typography className={style["label"]}>Time until loan expires</Typography>
            <Box className="flex fr w100" sx={{ alignItems: "center" }}>
              <Typography
                className={`${style["data"]}`}
                sx={{ color: canClaim ? "#fb1868" : undefined }}
              >
                {getLoanExpires()}
              </Typography>
              <LinearProgress
                variant="determinate"
                className={!canClaim ? style["progress-info"] : style["progress-error"]}
                value={getLoanProgress()}
                sx={{
                  width: "10rem",
                  marginLeft: "20px",
                  height: "8px",
                  borderRadius: "8px",
                }}
              />
            </Box>
          </Box>
          <Box className="flex fc">
            {!isPending &&
              loanDetails.lender.toLowerCase() === user.address.toLowerCase() && (
                <Button
                  variant="contained"
                  onClick={handleForecloseLoan}
                  disabled={!canClaim}
                >
                  Claim NFT
                </Button>
              )}
            {isPending && (
              <Button variant="contained">
                <CircularProgress color="inherit" />
              </Button>
            )}
          </Box>
        </Box>
      </Paper>
    </Container>
  );
}

export default LenderLoanDetails;
