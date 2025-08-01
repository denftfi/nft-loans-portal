import { Box, Typography } from "@mui/material";
import { NftPrice, NftPriceProvider } from "../../../types/backend-types";
import NabuLogoImage from "../../../../assets/images/nabu-logo.png";
import UpshotLogoImage from "../../../../assets/images/upshot-logo.png";
import NftBankLogoImage from "../../../../assets/images/nftbank-logo.png";
import InfoImage from "../../../../assets/images/info.png";

export interface PriceInfoProps {
  prices: NftPrice[];
}

export const PriceInfo = ({ prices }: PriceInfoProps): JSX.Element => {
  const getPriceProvider = (priceProvider: NftPriceProvider) => {
    switch (priceProvider) {
      case NftPriceProvider.Nabu:
        return "Nabu";
      case NftPriceProvider.Upshot:
        return "Upshot";
      case NftPriceProvider.NftBank:
        return "NFT Bank";
    }
  };

  const getPriceProviderLogo = (priceProvider: NftPriceProvider) => {
    switch (priceProvider) {
      case NftPriceProvider.Nabu:
        return NabuLogoImage;
      case NftPriceProvider.Upshot:
        return UpshotLogoImage;
      case NftPriceProvider.NftBank:
        return NftBankLogoImage;
    }
  };

  const getPriceProviderDiv = (price: NftPrice) => {
    return (
      <Box key={price.priceProvider} className="w100 flex fc">
        <Typography fontSize={16} sx={{ color: "#8991a2" }}>
          {getPriceProvider(price.priceProvider)} Valuation
        </Typography>
        <Box className="flex fr" sx={{ mt: "4px" }}>
          <img
            src={getPriceProviderLogo(price.priceProvider)}
            alt={price.priceProvider + " Logo"}
            style={{ height: "fit-content", marginRight: "10px" }}
          />
          <Typography fontSize={20}>
            {parseFloat(price.priceInEth).toFixed(2)} ETH
          </Typography>
        </Box>
      </Box>
    );
  };

  return (
    <Box sx={{ width: "100%", p: "16px" }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "auto auto",
          gridColumnGap: "24px",
          gridRowGap: "24px",
        }}
      >
        {prices.map((price) => getPriceProviderDiv(price))}
      </Box>
      <Box
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: "row",
          mt: "16px",
        }}
      >
        <img
          src={InfoImage}
          alt="Info"
          style={{ height: "fit-content", marginTop: "2px", marginLeft: "5px" }}
        />
        <Typography fontSize={12} sx={{ color: "#8991a2", ml: "10px" }}>
          Data provided is for informational purposes only
        </Typography>
      </Box>
    </Box>
  );
};

export default PriceInfo;
