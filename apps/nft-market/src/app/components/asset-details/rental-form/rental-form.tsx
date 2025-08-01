import { Avatar, Box, Button, Dialog, IconButton, Typography } from "@mui/material";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import { Asset, Rental } from "../../../types/backend-types";
import style from "./rental-form.module.scss";
import { useEffect, useState } from "react";
import { addressEllipsis } from "@fantohm/shared-helpers";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../../store";
import { useWeb3Context } from "@fantohm/shared-web3";
import { desiredNetworkId } from "../../../constants/network";
import { addAlert } from "../../../store/reducers/app-slice";
import previewNotAvailableDark from "../../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../../assets/images/preview-not-available-light.png";
import BlueChip from "../../../../assets/icons/blue-chip.svg";
import { contractCloseRental } from "../../../store/reducers/rental-slice";
import { useDeleteRentalMutation } from "../../../api/backend-api";

export interface RentalFormProps {
  asset: Asset;
  rental: Rental;
}

export const RentalForm = ({ asset, rental }: RentalFormProps): JSX.Element => {
  // currency info
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const dispatch: AppDispatch = useDispatch();
  const [isClaimPending, setIsClaimPending] = useState(false);
  const [deleteRental, { isLoading: isDeletingRental }] = useDeleteRentalMutation();
  const { user } = useSelector((state: RootState) => state.backend);
  const { chainId, provider } = useWeb3Context();
  const [showConfirm, setShowConfirm] = useState(false);
  const isLender = rental.lender.address?.toLowerCase() === user.address?.toLowerCase();
  const [remaining, setRemaining] = useState(
    Math.max(
      Math.floor(new Date(rental.expireAt).getTime() / 1000) -
        Math.floor(new Date().getTime() / 1000),
      0
    )
  );

  useEffect(() => {
    setTimeout(() => {
      setRemaining(Math.max(remaining - 1, 0));
    }, 1000);
  }, [remaining]);

  const handleClose = () => {
    setShowConfirm(false);
  };

  const onClaimNFT = async () => {
    if (!provider || !chainId) return;

    try {
      setIsClaimPending(true);
      const result = await dispatch(
        contractCloseRental({ rental, provider, networkId: desiredNetworkId })
      ).unwrap();

      if (!result) {
        dispatch(
          addAlert({
            message: "Failed to claim nft back from rental.",
            severity: "error",
          })
        );
      } else {
        await deleteRental(rental);
        dispatch(addAlert({ message: "NFT claimed back from rental." }));
      }
      window.location.reload();
    } catch (e) {
      console.log(e);
      dispatch(
        addAlert({
          message: "Failed to claim nft back from rental.",
          severity: "error",
        })
      );
    } finally {
      setIsClaimPending(false);
    }
  };

  return (
    <Box className="flex fc" sx={{ my: "1em" }}>
      <Box className={"flex fr ai-c"}>
        {!(isLender && remaining === 0) && (
          <Typography sx={{ marginLeft: "1rem", marginRight: "4rem", color: "#8991A2" }}>
            Time remaining
          </Typography>
        )}
        <Box className={"flex fr ai-c"}>
          {isLender && remaining === 0 ? (
            <Button
              onClick={() => {
                setShowConfirm(true);
              }}
              variant="contained"
            >
              Claim NFT
            </Button>
          ) : (
            <>
              <Box className={"flex fc"} sx={{ marginRight: "10px" }}>
                <Typography sx={{ fontSize: "30px" }}>
                  {Math.floor(remaining / 86400)}
                </Typography>
                <Typography sx={{ color: "#8991A2" }}>days</Typography>
              </Box>
              <Box className={"flex fc"} sx={{ marginRight: "10px" }}>
                <Typography sx={{ fontSize: "30px" }}>
                  {Math.floor((remaining % 86400) / 3600)}
                </Typography>
                <Typography sx={{ color: "#8991A2" }}>hours</Typography>
              </Box>
              <Box className={"flex fc"} sx={{ marginRight: "10px" }}>
                <Typography sx={{ fontSize: "30px" }}>
                  {Math.floor((remaining % 3600) / 60)}
                </Typography>
                <Typography sx={{ color: "#8991A2" }}>mins</Typography>
              </Box>
              <Box className={"flex fc"} sx={{ marginRight: "10px" }}>
                <Typography sx={{ fontSize: "30px" }}>
                  {Math.floor(remaining % 60)}
                </Typography>
                <Typography sx={{ color: "#8991A2" }}>secs</Typography>
              </Box>
            </>
          )}
        </Box>
      </Box>
      <Dialog
        onClose={() => {
          setShowConfirm(false);
        }}
        open={showConfirm}
        sx={{ padding: "1.5em" }}
        className={style["dialogContainer"]}
      >
        <Box className="flex fr fj-c">
          <h1 style={{ margin: "0 0 0.5em 0" }}>Claim NFT</h1>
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
          <Box className={"flex fr ai-c"}>
            <Avatar
              sx={{
                width: "70px",
                height: "70px",
                marginRight: "10px",
              }}
              src={
                asset?.imageUrl ||
                asset?.gifUrl ||
                asset?.threeDUrl ||
                (themeType === "dark"
                  ? previewNotAvailableDark
                  : previewNotAvailableLight)
              }
            />
            <Box className={"flex fc"}>
              <Box className={"flex fr ai-c"}>
                {asset?.name || ""}
                {asset?.collection?.verified === true && (
                  <img
                    src={BlueChip}
                    style={{ width: "fit-content", marginLeft: "10px" }}
                    alt="blue-chip"
                  />
                )}
              </Box>
              <Box className={"flex fr ai-c"}>
                Owner:{" "}
                <a
                  href={`https://etherscan.io/address/${rental.lender.address}`}
                  style={{ marginLeft: "10px" }}
                >
                  {isLender ? (
                    "You"
                  ) : (
                    <Box>{addressEllipsis(rental.lender.address)} </Box>
                  )}
                </a>
              </Box>
            </Box>
          </Box>
          <Button
            onClick={onClaimNFT}
            variant="contained"
            style={{ marginTop: "2rem" }}
            disabled={isClaimPending || isDeletingRental}
          >
            Claim
          </Button>
          <Button onClick={handleClose} variant="text">
            Cancel
          </Button>
        </Box>
      </Dialog>
    </Box>
  );
};

export default RentalForm;
