import { capitalizeFirstLetter } from "@fantohm/shared-helpers";
import { Box, ToggleButton } from "@mui/material";
import { Dispatch, SetStateAction } from "react";
import styles from "./loan-status-filter.module.scss";

export interface LoanStatusFilterProps {
  loanMode: number;
  setLoanMode: Dispatch<SetStateAction<number>>;
}

export const LoanStatusFilter = ({
  loanMode,
  setLoanMode,
}: LoanStatusFilterProps): JSX.Element => {
  return (
    <Box className={styles["filterElems"]}>
      {["all", "active", "past"].map((title, index) => (
        <ToggleButton
          sx={{ m: "5px" }}
          value="check"
          selected={loanMode === index}
          onChange={() => setLoanMode(loanMode === index ? 0 : index)}
          key={`filter-btn-${index}`}
          className="highContrast"
        >
          {capitalizeFirstLetter(title)} Loans
        </ToggleButton>
      ))}
    </Box>
  );
};

export default LoanStatusFilter;
