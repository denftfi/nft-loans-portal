/* eslint-disable jsx-a11y/img-redundant-alt */
import { useState } from "react";
import {
  Box,
  Button,
  Container,
  Dialog,
  IconButton,
  TableBody,
  TableRow,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { CancelOutlined } from "@mui/icons-material";
import { COffer, Collection } from "../../types/backend-types";
import { PaperTable, PaperTableHead, PaperTableCell } from "@fantohm/shared-ui-themes";
import { COfferListItem } from "../coffers-list/coffer-list-item";
import { COffersListFields } from "../coffers-list/coffers-list";
import MakeCOffer from "../make-coffer/make-coffer";
import PageButtons from "../page-buttons/page-buttons";
import style from "./manage-coffers.module.scss";

export interface ManageCOffersProps {
  handleViewAll: (collection: string) => void;
  coffers: COffer[];
  collection: Collection;
  onClose: () => void;
}

const fields = [
  COffersListFields.ASSET,
  COffersListFields.NAME,
  COffersListFields.OFFER_VALUE,
  COffersListFields.REPAYMENT,
  COffersListFields.APR,
  COffersListFields.DURATION,
];

export const ManageCOffers = ({
  collection,
  handleViewAll,
  coffers,
  onClose,
}: ManageCOffersProps): JSX.Element => {
  const [page, setPage] = useState(0);
  const [isMaking, setMaking] = useState(false);

  const theme = useTheme();
  const isSmall = useMediaQuery(theme.breakpoints.down("sm"));

  return (
    <Dialog
      open
      fullWidth
      onClose={onClose}
      sx={{ padding: "1.5em" }}
      className={style["dialogContainer"]}
    >
      <Box className="flex fr fj-c">
        <h1 style={{ margin: "0 0 0.5em 0" }}>Manage collection offers</h1>
      </Box>
      <Box className="flex fr fj-fe" sx={{ position: "absolute", right: "16px" }}>
        <IconButton onClick={onClose}>
          <CancelOutlined />
        </IconButton>
      </Box>
      <Box
        className={`flex fc ${style["body"]}`}
        sx={{ borderTop: "1px solid #aaaaaa", paddingTop: "1em" }}
      >
        <Container
          className={style["offerContainer"]}
          sx={{
            p: 0,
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
                {fields.map((field: COffersListFields, index: number) => (
                  <PaperTableCell
                    key={`offer-table-header-${index}`}
                    className={style["offersHead"]}
                    sx={index === fields.length - 1 && !isSmall ? { float: "right" } : {}}
                  >
                    {field}
                  </PaperTableCell>
                ))}
              </TableRow>
            </PaperTableHead>
            <TableBody>
              {coffers
                .slice(page * 3, page * 3 + 3)
                .map((coffer: COffer, index: number) => (
                  <COfferListItem
                    isLender
                    key={`offer-${index}`}
                    coffer={coffer}
                    fields={fields}
                  />
                ))}
            </TableBody>
          </PaperTable>
        </Container>
        <PageButtons
          sx={{ px: "2rem", my: "0.5rem" }}
          page={page}
          count={Math.ceil(coffers.length / 3)}
          goTo={(p) => setPage(p)}
        />
        <Button
          variant="contained"
          sx={{ minWidth: "300px", maxWidth: "500px", alignSelf: "center" }}
          onClick={() => setMaking(true)}
        >
          Make collection offer
        </Button>
      </Box>
      {isMaking && (
        <MakeCOffer
          collection={collection}
          onClose={() => setMaking(false)}
          handleViewAll={handleViewAll}
        />
      )}
    </Dialog>
  );
};

export default ManageCOffers;
