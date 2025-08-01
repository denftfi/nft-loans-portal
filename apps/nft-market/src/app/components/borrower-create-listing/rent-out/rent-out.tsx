import { Box, Button, Dialog, IconButton } from "@mui/material";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import style from "./rent-out.module.scss";
import { useState } from "react";
import { RentForm } from "../rent-form/rent-form";
import { Asset, RentalRequest } from "../../../types/backend-types";

export interface RentOutProps {
  open: boolean;
  asset: Asset;
  request?: RentalRequest | undefined;
  onClose: (value: boolean) => void;
}

export enum DialogState {
  DISCLAIMER,
  TERMS,
}

export const RentOut = (props: RentOutProps): JSX.Element => {
  const [dialogState, setDialogState] = useState<DialogState>(
    props.request ? DialogState.TERMS : DialogState.DISCLAIMER
  );
  const { onClose, open } = props;

  const handleClose = () => {
    onClose(false);
    // resetting state displays content before the window rerenders.
    // Adding timeout so user doesn't see it.
    setTimeout(() => {
      setDialogState(DialogState.DISCLAIMER);
    }, 300);
  };

  const DisclaimerComponent = (): JSX.Element => {
    return (
      <>
        <ul>
          Here are a few things must acknowledge before you continue:
          <li>
            Listing an NFT renting means you are granting Liqd access to manage this NFT.
          </li>
          <li>
            When a user rents the NFT, they are granted access to the NFT’s rental wallet
            once the rental terms have been accepted by you, the owner.
          </li>
          <li>
            While the rental agreement is in place, the renter will gain temporary access
            to your NFT for the duration of the rental agreement but will not be able to
            transfer the NFT outside of NFT’s rental wallet .
          </li>
          <li>
            Upon expiration of the rental agreement the rented NFT is automatically
            transfer back to you, the owner.
          </li>
          <li>Funding for the rental terms is paid upon accepting an offer.</li>
        </ul>
        <Button onClick={onAcceptTerms} variant="contained">
          Accept & continue
        </Button>
      </>
    );
  };

  const onAcceptTerms = () => {
    setDialogState(DialogState.TERMS);
  };

  return (
    <Dialog
      onClose={handleClose}
      open={open}
      sx={{ padding: "1.5em" }}
      fullWidth
      className={style["dialogContainer"]}
    >
      <Box className="flex fr fj-c">
        {dialogState === DialogState.DISCLAIMER && (
          <h1 style={{ margin: "0 0 0.5em 0" }}>NFT Renting</h1>
        )}
        {dialogState === DialogState.TERMS && (
          <h1 style={{ margin: "0 0 0.5em 0" }}>List for rent</h1>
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
        sx={{ borderTop: "1px solid #aaaaaa", paddingTop: "1em" }}
      >
        {dialogState === DialogState.DISCLAIMER && <DisclaimerComponent />}
        {dialogState === DialogState.TERMS && (
          <RentForm
            asset={props.asset}
            request={props.request}
            onClose={onClose}
            key={`list-terms-${props.asset.tokenId}`}
            type="borrow"
          />
        )}
      </Box>
    </Dialog>
  );
};

export default RentOut;
