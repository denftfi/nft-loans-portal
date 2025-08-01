import { Box, Button, Grid } from "@mui/material";

type ListTypeProps = {
  onChooseSetTerms: () => void;
  onChooseGetOffers: () => void;
};

export const ListType = ({ onChooseSetTerms, onChooseGetOffers }: ListTypeProps) => {
  return (
    <Box className="flex fc ai-c">
      <h2 className="">Choose your Listing Type</h2>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6} className="flex fc ai-c">
          <Button variant="contained" onClick={onChooseSetTerms}>
            Set Terms
          </Button>
          <p style={{ textAlign: "center" }}>
            Define the terms you're looking for. Configure the APR, loan amount, and
            duration to your liking.
          </p>
        </Grid>
        <Grid item xs={12} md={6} className="flex fc ai-c">
          <Button variant="contained" onClick={onChooseGetOffers}>
            Get Offers
          </Button>
          <p style={{ textAlign: "center" }}>
            Get offers from lenders. You can choose the best offer or set your own.
          </p>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ListType;
