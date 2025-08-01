import { PaperTable, PaperTableCell, PaperTableHead } from "@fantohm/shared-ui-themes";
import { Box, CircularProgress, Container, TableBody, TableRow } from "@mui/material";
import { Rental } from "../../types/backend-types";
import style from "./rental-list.module.scss";
import { RentalListItem } from "./rental-list-item";

export enum RentalListFields {
  ASSET = "Asset",
  NAME = "Name",
  OFFERED_BY = "Offered by",
  TOTAL_VALUE = "Total Value",
  PER_DAY = "Per day",
  DURATION = "Duration",
  EXPIRATION = "Due",
  DUE = "Due",
  OFFER_MADE = "Offer Made",
  LENDER_ADDRESS = "Lender",
  BORROWER_ADDRESS = "Borrower",
  RENTAL_WALLET_ADDRESS = "Rental Wallet",
  STATUS = "Status",
}

export interface RentalListProps {
  rentals: Rental[] | undefined;
  fields: RentalListFields[];
  isLoading?: boolean;
  title?: string;
}

export const RentalList = ({
  rentals,
  fields,
  isLoading,
  title,
}: RentalListProps): JSX.Element => {
  if (isLoading) {
    return (
      <Box className="flex fr fj-c" sx={{ mb: "30px" }}>
        <CircularProgress />
      </Box>
    );
  }
  if ((!rentals || rentals.length < 1) && !isLoading) {
    // eslint-disable-next-line react/jsx-no-useless-fragment
    return <></>;
  }
  return (
    <>
      <Container sx={{ mt: "30px" }}>
        <h2 className={style["title"]}>
          {title || "Rentals"} ({!!rentals && rentals.length})
        </h2>
      </Container>
      <Container
        className={style["offerContainer"]}
        sx={{
          overflow: "auto",
          scrollbarWidth: "thin",
          "&::-webkit-scrollbar": {
            width: "0.4em",
          },
          "&::-webkit-scrollbar-track": {
            background: "transparent",
            borderRadius: "50px",
          },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "#374FFF",
            borderRadius: "50px",
          },
        }}
      >
        <PaperTable>
          <PaperTableHead>
            <TableRow>
              {fields.map((field: RentalListFields, index: number) => (
                <PaperTableCell
                  key={`offer-table-header-${index}`}
                  className={style["offersHead"]}
                  style={{ textAlign: "center" }}
                >
                  {field}
                </PaperTableCell>
              ))}
              <PaperTableCell></PaperTableCell>
            </TableRow>
          </PaperTableHead>
          <TableBody>
            {rentals &&
              !isLoading &&
              rentals.map((rental: Rental, index: number) => (
                <RentalListItem key={`rental-${index}`} rental={rental} fields={fields} />
              ))}
          </TableBody>
        </PaperTable>
      </Container>
    </>
  );
};

export default RentalList;
