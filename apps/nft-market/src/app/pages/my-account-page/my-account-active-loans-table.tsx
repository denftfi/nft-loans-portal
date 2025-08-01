import {
  addressEllipsis,
  formatCurrency,
  formatDateTimeString,
} from "@fantohm/shared-helpers";
import {
  PaperTable,
  PaperTableCell,
  PaperTableHead,
  PaperTableRow,
} from "@fantohm/shared-ui-themes";
import { prettifySeconds, useWeb3Context } from "@fantohm/shared-web3";
import {
  Avatar,
  Box,
  Chip,
  LinearProgress,
  TableBody,
  TableContainer,
  TableRow,
  Tooltip,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { desiredNetworkId } from "../../constants/network";
import { useTermDetails } from "../../hooks/use-term-details";
import { AppDispatch, RootState } from "../../store";
import PageButtons from "../../components/page-buttons/page-buttons";
import { loadCurrencyFromAddress } from "../../store/reducers/currency-slice";
import { getLoanDetailsFromContract, LoanDetails } from "../../store/reducers/loan-slice";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import { Loan, LoanStatus } from "../../types/backend-types";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";
import style from "./my-account-active-loans-table.module.scss";

type MyAccountActiveLoansTableProps = {
  loading: boolean;
  loans: Loan[];
  count: number;
  page: number;
  goToPage: (p: number) => void;
};

const LoanRow = ({ loan }: { loan: Loan }): JSX.Element => {
  const { provider } = useWeb3Context();
  const dispatch: AppDispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.backend);
  const { repaymentTotal } = useTermDetails(loan.term);
  const [loanDetails, setLoanDetails] = useState<LoanDetails>();
  const themeType = useSelector((state: RootState) => state.theme.mode);

  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, loan.term.currencyAddress)
  );

  useEffect(() => {
    dispatch(loadCurrencyFromAddress(loan.term.currencyAddress));
  }, [loan]);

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

  return (
    <PaperTableRow>
      <PaperTableCell>
        <Avatar
          className="squared"
          alt={loan.assetListing.asset.name || ""}
          src={
            loan.assetListing.asset?.imageUrl ||
            loan.assetListing.asset?.gifUrl ||
            loan.assetListing.asset?.threeDUrl ||
            (themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight)
          }
        />
      </PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>
        <Link
          to={`/asset/${loan.assetListing.asset.assetContractAddress}/${loan.assetListing.asset.tokenId}`}
        >
          {loan.assetListing.asset.name}
        </Link>
      </PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>
        <Box className="flex fr ai-c">
          <Tooltip
            title={`~${formatCurrency(loan.term.amount * currency?.lastPrice, 2)}`}
          >
            <span>{loan.term.amount.toFixed(4)}</span>
          </Tooltip>
          <Tooltip title={currency?.name || ""}>
            <img
              src={currency?.icon}
              alt={currency?.symbol}
              style={{
                height: "20px",
                width: "20px",
                marginLeft: "5px",
                marginBottom: "4px",
              }}
            />
          </Tooltip>
        </Box>
      </PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>
        <Box className="flex fr ai-c">
          <Tooltip title={`~${formatCurrency(repaymentTotal * currency?.lastPrice, 2)}`}>
            <span>{repaymentTotal.toFixed(4)}</span>
          </Tooltip>
          <Tooltip title={currency?.name || ""}>
            <img
              src={currency?.icon}
              alt={currency?.symbol}
              style={{
                height: "20px",
                width: "20px",
                marginLeft: "5px",
                marginBottom: "4px",
              }}
            />
          </Tooltip>
        </Box>
      </PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>{loan.term.apr}%</PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>
        {prettifySeconds(loan.term.duration * 86400, "day")}
      </PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>
        {formatDateTimeString(loanDetails?.endDateTime || new Date())}
      </PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>
        {loan.borrower.address.toLowerCase() === user.address.toLowerCase()
          ? "You"
          : addressEllipsis(loan.borrower.address)}
      </PaperTableCell>
      <PaperTableCell className={style["offersRow"]}>
        {loan.lender.address.toLowerCase() === user.address.toLowerCase()
          ? "You"
          : addressEllipsis(loan.lender.address)}
      </PaperTableCell>
      <PaperTableCell>
        {loan.status === LoanStatus.Active && <Chip label="Escrow" />}
        {loan.status === LoanStatus.Default && <Chip label="Foreclose" />}
        {loan.status === LoanStatus.Complete && <Chip label="Completed" />}
      </PaperTableCell>
    </PaperTableRow>
  );
};

export const MyAccountActiveLoansTable = ({
  loading,
  loans,
  count,
  page,
  goToPage,
}: MyAccountActiveLoansTableProps): JSX.Element => {
  return (
    <TableContainer>
      <PaperTable aria-label="Active investments">
        <PaperTableHead>
          <TableRow>
            <PaperTableCell className={style["offersHead"]}>Asset</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Name</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Loan Value</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Repayment</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>APR</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Duration</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Due</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Borrower</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Lender</PaperTableCell>
            <PaperTableCell className={style["offersHead"]}>Status</PaperTableCell>
            <PaperTableCell />
          </TableRow>
        </PaperTableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <PaperTableCell colSpan={10}>
                <LinearProgress />
              </PaperTableCell>
            </TableRow>
          ) : (
            loans.map(
              (loan: Loan, index: number) =>
                loan.assetListing && (
                  <LoanRow loan={loan} key={`ma-invests-table-${index}`} />
                )
            )
          )}
        </TableBody>
      </PaperTable>
      <PageButtons
        sx={{ px: "2rem", mt: "0.5rem", mb: "2rem" }}
        page={page}
        count={Math.ceil(count / 5)}
        goTo={goToPage}
      />
    </TableContainer>
  );
};

export default MyAccountActiveLoansTable;
