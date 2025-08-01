import { useWeb3Context } from "@fantohm/shared-web3";
import { Box, Button, Container, Paper, SxProps, Theme } from "@mui/material";
import { useMemo, useState } from "react";
import { useGetCollectionsQuery, useGetRentalRequestsQuery } from "../../api/backend-api";
import { Asset, RentalRequestType } from "../../types/backend-types";
//import style from "./borrower-create-listing.module.scss";
import RentOut from "./rent-out/rent-out";
import ListAsCollateral from "../list-as-collateral/list-as-collateral";
import { useRentalDebug } from "../../hooks/use-rental-debug";

export interface BorrowerCreateListingProps {
  asset: Asset;
  sx?: SxProps<Theme>;
}

export const BorrowerCreateListing = (props: BorrowerCreateListingProps): JSX.Element => {
  const { address } = useWeb3Context();
  const isRentalDebug = useRentalDebug();
  const { data: rentalRequests } = useGetRentalRequestsQuery(
    {
      lender: address,
      type: RentalRequestType.TokenRequestByLender,
      contractAddresses: props.asset.assetContractAddress,
      tokenIds: props.asset.tokenId,
    },
    { skip: !isRentalDebug }
  );
  const { data: collections } = useGetCollectionsQuery({
    contractAddress: props.asset.assetContractAddress || "123",
  });
  const [listAsCollateralDialogOpen, setListAsCollateralDialogOpen] = useState(false);
  const [rentOutDialogOpen, setRentOutDialogOpen] = useState(false);

  const isVerified = useMemo(
    () =>
      props.asset?.collection?.verified ||
      (collections || []).find(
        (x) =>
          x.contractAddress.toLowerCase() ===
          (props.asset && props.asset.assetContractAddress.toLowerCase())
      )?.verified,
    [collections, props.asset]
  );

  const onClickListAsCollateral = () => {
    setListAsCollateralDialogOpen(true);
  };
  const onListAsCollateralDialogClose = (accepted: boolean) => {
    setListAsCollateralDialogOpen(false);
  };
  const onClickRentOut = () => {
    setRentOutDialogOpen(true);
  };
  const onRentOutDialogClose = (accepted: boolean) => {
    setRentOutDialogOpen(false);
  };

  return (
    <Container sx={props.sx}>
      <ListAsCollateral
        onClose={onListAsCollateralDialogClose}
        open={listAsCollateralDialogOpen}
        asset={props.asset}
      />
      {isRentalDebug && props.asset.collection?.verified === true && (
        <RentOut
          onClose={onRentOutDialogClose}
          open={rentOutDialogOpen}
          asset={props.asset}
          request={
            rentalRequests && rentalRequests.length > 0 ? rentalRequests[0] : undefined
          }
        />
      )}
      <Paper>
        <Box className="flex fr fj-sa fw">
          {(!rentalRequests || rentalRequests.length == 0) &&
            props.asset.collection?.verified === true && (
              <Button variant="contained" onClick={onClickListAsCollateral}>
                List this asset as collateral
              </Button>
            )}
          {isRentalDebug && props.asset.collection?.verified === true && (
            <Button
              variant="contained"
              onClick={onClickRentOut}
              sx={{ marginLeft: "100px" }}
            >
              {rentalRequests && rentalRequests.length > 0
                ? "Update rent terms"
                : "Rent out"}
            </Button>
          )}
          {!isVerified && (
            <Box className="flex fc fj-c ai-c">
              <span>Collection not verified.</span>
              <Button
                variant="contained"
                href="https://discord.com/channels/898926223969886250/1006570460995125368"
              >
                Request collection whitelist on Discord
              </Button>
            </Box>
          )}
        </Box>
      </Paper>
    </Container>
  );
};

export default BorrowerCreateListing;
