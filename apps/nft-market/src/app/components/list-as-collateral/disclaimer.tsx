import { Button } from "@mui/material";

type DisclaimerProps = {
  onAcceptTerms: () => void;
};

export const Disclaimer = ({ onAcceptTerms }: DisclaimerProps): JSX.Element => {
  return (
    <>
      <ul>
        By continuing, you agree and accept the below terms and conditions.
        <li>
          To grant Liqd the full management and control access to your NFT posted as
          collateral.
        </li>
        <li>
          To pay the full interest amount on the acquired loan even when its repayment is
          completed within the agreed upon terms.
        </li>
        <li>
          To repay the loan with interest only with the wallet address used to sign the
          loan contract.
        </li>
        <li>
          That the lender becomes the sole owner of your NFT should your loan has been
          defaulted on.
        </li>
        <li>
          You cannot repay any loans and negotiate new loan terms after the loans have
          been defaulted on.
        </li>
      </ul>
      <Button onClick={onAcceptTerms} variant="contained">
        Accept & continue
      </Button>
    </>
  );
};

export default Disclaimer;
