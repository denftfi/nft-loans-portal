/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { Box, Typography } from "@mui/material";
import { useGetRentalsQuery } from "../../../api/backend-api";
import { RentalStatus } from "../../../types/backend-types";
import style from "./my-account-rentals.module.scss";
import { useSelector } from "react-redux";
import { RootState } from "../../../store";
import RentalList, {
  RentalListFields,
} from "../../../components/rental-list/rental-list";
import { useRentalDebug } from "../../../hooks/use-rental-debug";

export function MyAccountRentals() {
  const { user } = useSelector((state: RootState) => state.backend);
  const isRentalDebug = useRentalDebug();

  const { isLoading: isActiveRentalsAsLenderLoading, data: activeRentalsAsLender } =
    useGetRentalsQuery(
      {
        sortQuery: "rental.updatedAt:DESC",
        lender: user.address,
        status: RentalStatus.Inrent,
      },
      {
        skip: !user.address,
      }
    );
  const { isLoading: isActiveRentalsAsBorrowerLoading, data: activeRentalsAsBorrower } =
    useGetRentalsQuery(
      {
        sortQuery: "rental.updatedAt:DESC",
        borrower: user.address,
        status: RentalStatus.Inrent,
      },
      {
        skip: !user.address,
      }
    );

  const rentalFields = [
    RentalListFields.ASSET,
    RentalListFields.NAME,
    RentalListFields.TOTAL_VALUE,
    RentalListFields.PER_DAY,
    RentalListFields.DURATION,
    RentalListFields.DUE,
    RentalListFields.BORROWER_ADDRESS,
    RentalListFields.LENDER_ADDRESS,
    RentalListFields.RENTAL_WALLET_ADDRESS,
    RentalListFields.STATUS,
  ];

  if (!isRentalDebug) {
    return <></>;
  }

  return (
    <Box className={`flex fc fj-c ai-c ${style["responsive_table"]}`} sx={{ mt: "50px" }}>
      <Box className={style["detailInfoBox"]}>
        <RentalList
          rentals={activeRentalsAsLender}
          isLoading={false}
          fields={rentalFields}
          title="Active rentals as a lender"
        />
      </Box>
      <Box className={style["detailInfoBox"]}>
        <RentalList
          rentals={activeRentalsAsBorrower}
          isLoading={false}
          fields={rentalFields}
          title="Active rentals as a borrower"
        />
      </Box>
      {!isActiveRentalsAsLenderLoading && !isActiveRentalsAsBorrowerLoading && (
        <Box>
          <Typography variant="h5" sx={{ mt: "20px", mb: "20px " }}>
            {activeRentalsAsLender?.length === 0 &&
              activeRentalsAsBorrower?.length === 0 &&
              "You don`t currently have any offers"}
          </Typography>
        </Box>
      )}
    </Box>
  );
}

export default MyAccountRentals;
