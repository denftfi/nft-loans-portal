import { Box, Button, Typography } from "@mui/material";

type AcceptCOfferProps = {
  onAcceptTerms: () => void;
};

export const AcceptCOffer = ({ onAcceptTerms }: AcceptCOfferProps): JSX.Element => {
  return (
    <>
      <Box sx={{ padding: "20px", paddingLeft: "50px", paddingRight: "50px" }}>
        <Typography fontSize="18px">
          Here are a few things must acknowledge before you continue:
        </Typography>
        <Typography fontWeight="bold" fontSize="14px" sx={{ my: "15px" }}>
          You can repay a loan at any time within the agreed terms, but you must still pay
          the full interest amount.
        </Typography>
        <Typography fontWeight="bold" fontSize="14px" sx={{ my: "15px" }}>
          You can only repay the loan from the wallet you started the loan with.
        </Typography>
        <Typography fontWeight="bold" fontSize="14px" sx={{ my: "15px" }}>
          You can only repay the loan in one single repayment, i.e. not partially.
        </Typography>
        <Typography fontWeight="bold" fontSize="14px" sx={{ my: "15px" }}>
          Once a loan has been defaulted on, it cannot be repaid any longer and the lender
          becomes the sole owner.
        </Typography>
        <Typography fontWeight="bold" fontSize="14px" sx={{ my: "15px" }}>
          Once you have made payment of the loan back in full, including interest, the NFT
          will be released from the lender's wallet
        </Typography>
      </Box>
      <Button onClick={onAcceptTerms} variant="contained">
        Accept & continue
      </Button>
    </>
  );
};

export default AcceptCOffer;
