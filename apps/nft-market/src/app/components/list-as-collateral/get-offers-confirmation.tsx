import { Box, Button, CircularProgress } from "@mui/material";
import { useMemo } from "react";
import { useDispatch } from "react-redux";
import { useCreateRequestOffersListingMutation } from "../../api/backend-api";
import { AppDispatch } from "../../store";
import { addAlert } from "../../store/reducers/app-slice";
import { Asset } from "../../types/backend-types";

type GetOffersConfirmationProps = {
  onClose: (value: boolean) => void;
  asset: Asset;
};

export const GetOffersConfirmation = ({ onClose, asset }: GetOffersConfirmationProps) => {
  const dispatch: AppDispatch = useDispatch();
  const [createGetOffersRequest, { isLoading, reset }] =
    useCreateRequestOffersListingMutation();

  const handleConfirm = async () => {
    try {
      const listing = await createGetOffersRequest({
        contractAddress: asset.assetContractAddress,
        tokenId: asset.tokenId,
      });
      dispatch(
        addAlert({
          message: "Asset has been listed to solicit offers.",
          severity: "success",
        })
      );
      onClose(true);
    } catch {
      dispatch(
        addAlert({
          message: "Failed to list asset.",
          severity: "error",
        })
      );
    } finally {
      reset();
    }
  };

  const isPending = useMemo(() => {
    return false;
  }, []);

  return (
    <Box className="flex fc ai-c">
      <h2 className="">Request Offers Confirmation</h2>
      <p style={{ marginBottom: "2rem" }}>
        By pressing confirm your NFT will be listed and lenders will be able to submit
        offers that you can accept.
      </p>
      {isPending && (
        <CircularProgress
          sx={{ color: "primary.main", width: "2rem", height: "2rem", my: "0.63rem" }}
        />
      )}
      {!isPending && (
        <Button variant="contained" onClick={handleConfirm} sx={{ width: "100%" }}>
          Confirm
        </Button>
      )}
    </Box>
  );
};
