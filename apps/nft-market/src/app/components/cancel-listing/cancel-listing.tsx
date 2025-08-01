import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useWeb3Context } from "@fantohm/shared-web3";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  Typography,
} from "@mui/material";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import {
  AssetStatus,
  Listing,
  ListingStatus,
  TermsType,
} from "../../types/backend-types";
import { getAssetListingStatus, useUpdateListingMutation } from "../../api/backend-api";
import { AppDispatch, RootState } from "../../store";
import { addAlert } from "../../store/reducers/app-slice";
import style from "./cancel-listing.module.scss";
import { listingCancel } from "../../store/reducers/loan-slice";
import { desiredNetworkId } from "../../constants/network";

export interface CancelListingProps {
  listing: Listing;
  onClose: (value: boolean) => void;
  open: boolean;
}

export const CancelListing = ({
  onClose,
  open,
  listing,
}: CancelListingProps): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const { address, chainId, provider } = useWeb3Context();
  // update term backend api call
  const [updateListingApi] = useUpdateListingMutation();
  // primary form pending state
  const [isPending, setIsPending] = useState(false);

  const isOwner = useMemo(() => {
    return address.toLowerCase() === listing.asset?.owner?.address.toLowerCase();
  }, [listing, address]);

  // nft permission status updates from state
  const {
    checkPermStatus,
    requestPermStatus,
    checkErc20AllowanceStatus,
    requestErc20AllowanceStatus,
  } = useSelector((state: RootState) => state.wallet);

  const handleClose = () => {
    onClose(false);
  };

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

  const handleCancelListing = async () => {
    if (!provider || !chainId || !listing) return;
    // send listing data to backend
    setIsPending(true);
    try {
      const assetListingStatus = await getAssetListingStatus(listing.id || "");
      if (
        assetListingStatus !== ListingStatus.Listed &&
        assetListingStatus !== ListingStatus.Pending
      ) {
        setIsPending(false);
        dispatch(
          addAlert({
            message: "Failed to cancel a listing because your term is already accepted.",
            severity: "error",
          })
        );
        onClose(true);
        return;
      }
      if (listing.term.type === TermsType.STANDARD) {
        const listingCancelParams = {
          sig: listing.term.signature,
          provider,
          networkId: desiredNetworkId,
        };
        const listingCancelResult = await dispatch(
          listingCancel(listingCancelParams)
        ).unwrap();
        if (!listingCancelResult) {
          setIsPending(false);
          return; //todo: throw nice error
        }
      }
      const cancelledListing = {
        ...listing,
        asset: { ...listing.asset, status: AssetStatus.Ready },
        status: ListingStatus.Cancelled,
      };

      const result: any = await updateListingApi(cancelledListing);
      if (result?.error) {
        if (result?.error?.status === 403) {
          dispatch(
            addAlert({
              message:
                "Failed to cancel a listing because your signature is expired or invalid.",
              severity: "error",
            })
          );
        } else {
          dispatch(addAlert({ message: result?.error?.data.message, severity: "error" }));
        }
      } else {
        dispatch(addAlert({ message: "Listing has been cancelled." }));
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsPending(false);
      onClose(true);
    }
  };

  return (
    <Dialog
      onClose={() => {
        if (!isPending) {
          handleClose();
        }
      }}
      open={open}
      sx={{ padding: "1.5em" }}
      fullWidth
    >
      <Box className="flex fr fj-c">
        <h1 style={{ margin: "0 0 0.5em 0" }}>Cancel listing</h1>
      </Box>
      <Box
        className={`flex fr fj-fe ${style["header"]}`}
        sx={{
          position: "absolute",
          right: { xs: "0", sm: "16px" },
          top: { xs: "0", sm: "24px" },
        }}
      >
        <IconButton
          disabled={isPending}
          onClick={() => {
            handleClose();
          }}
        >
          <CancelOutlinedIcon />
        </IconButton>
      </Box>
      <Box className={`flex fc ${style["body"]}`} sx={{ borderTop: "1px solid #aaaaaa" }}>
        <Box className="flex fc" sx={{ padding: "1em" }}>
          <Box className="flex fc" sx={{ padding: "1em" }}>
            {listing.term.type === TermsType.OFFER_REQUEST && (
              <Typography>You will lose all of the existing offers.</Typography>
            )}
            <Typography>
              Do you {listing.term.type === TermsType.OFFER_REQUEST ? "still " : ""}want
              to cancel listing?
            </Typography>
          </Box>
          {isOwner && !isPending && listing && (
            <Button variant="contained" onClick={handleCancelListing}>
              Cancel Listing
            </Button>
          )}
          {isPending && (
            <Button variant="contained" disabled>
              <CircularProgress />
            </Button>
          )}
        </Box>
      </Box>
    </Dialog>
  );
};

export default CancelListing;
