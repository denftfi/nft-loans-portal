import { Box } from "@mui/material";
import BgCardBorder from "../../../assets/images/bg-card-border.png";

export const CardBorder = (): JSX.Element => {
  return (
    <Box
      sx={{
        position: "absolute",
        left: "0",
        top: "0",
        zIndex: "-1",
        width: "100%",
        height: "100%",
        display: { xs: "none", md: "inline-block" },
      }}
    >
      <img
        style={{
          width: "100%",
          height: "100%",
        }}
        src={BgCardBorder}
        alt=""
      />
    </Box>
  );
};
