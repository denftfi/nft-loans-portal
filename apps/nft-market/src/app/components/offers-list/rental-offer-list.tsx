import { PaperTable, PaperTableCell, PaperTableHead } from "@fantohm/shared-ui-themes";
import { Box, CircularProgress, Container, TableBody, TableRow } from "@mui/material";
import { RentalRequest } from "../../types/backend-types";
import style from "./offers-list.module.scss";
import { RentalOfferListItem } from "./rental-offer-list-item";

export enum RentalOffersListFields {
  ASSET = "Asset",
  NAME = "Name",
  OFFERED_BY = "Offered by",
  OFFER_VALUE = "Offer Value",
  DURATION = "Duration",
  EXPIRATION = "Expires",
  OFFER_MADE = "Offer Made",
  LENDER_ADDRESS = "Lender",
  BORROWER_ADDRESS = "Borrower",
}

export interface RentalOffersListProps {
  offers: RentalRequest[] | undefined;
  fields: RentalOffersListFields[];
  isLoading?: boolean;
  title?: string;
}

export const RentalOffersList = ({
  offers,
  fields,
  isLoading,
  title,
}: RentalOffersListProps): JSX.Element => {
  if (isLoading) {
    return (
      <Box className="flex fr fj-c" sx={{ mb: "30px" }}>
        <CircularProgress />
      </Box>
    );
  }
  if ((!offers || offers.length < 1) && !isLoading) {
    // eslint-disable-next-line react/jsx-no-useless-fragment
    return <></>;
  }
  return (
    <>
      <Container sx={{ mt: "30px" }}>
        <h2 className={style["title"]}>
          {title || "Offers"} ({!!offers && offers.length})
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
              {fields.map((field: RentalOffersListFields, index: number) => (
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
            {offers &&
              !isLoading &&
              offers.map((offer: RentalRequest, index: number) => (
                <RentalOfferListItem
                  key={`rental-offer-${index}`}
                  offer={offer}
                  fields={fields}
                />
              ))}
          </TableBody>
        </PaperTable>
      </Container>
    </>
  );
};

export default RentalOffersList;
