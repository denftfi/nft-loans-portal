import { Button, Dialog, Typography } from "@mui/material";
import DialogActions from "@material-ui/core/DialogActions";
import DialogContent from "@material-ui/core/DialogContent";
import { Dispatch, SetStateAction } from "react";

export type ConfirmDialogProps = {
  title: string;
  principal: number;
  platformFee: number;
  currencySymbol: string;
  interest: number;
  duration: number;
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
  onConfirm: () => void;
};

const ConfirmDialog = (props: ConfirmDialogProps): JSX.Element => {
  const {
    title,
    principal,
    platformFee,
    currencySymbol,
    interest,
    duration,
    open,
    setOpen,
    onConfirm,
  } = props;
  return (
    <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="confirm-dialog">
      <DialogContent>
        <Typography sx={{ fontSize: "1.75em" }}>{title}</Typography>
        <hr />
        <Typography>
          Principal: {principal} {currencySymbol}
        </Typography>
        <Typography>
          Interest: {interest.toFixed(5)} {currencySymbol}
        </Typography>
        <Typography>
          Platform Fee: {platformFee.toFixed(6)} {currencySymbol}
        </Typography>
        <Typography>
          Total to fund: {principal + platformFee} {currencySymbol}
        </Typography>
        <Typography>
          Total repayment: {(principal + interest + platformFee).toFixed(5)}{" "}
          {currencySymbol}
        </Typography>
        <Typography>Loan expires in: {duration} days</Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={() => setOpen(false)}>
          No
        </Button>
        <Button
          variant="contained"
          onClick={() => {
            setOpen(false);
            onConfirm();
          }}
        >
          Yes
        </Button>
      </DialogActions>
    </Dialog>
  );
};
export default ConfirmDialog;
