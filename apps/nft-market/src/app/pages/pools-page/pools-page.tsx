/* eslint-disable jsx-a11y/img-redundant-alt */
import { Box, Button, Container, Grid, Typography } from "@mui/material";
import { InfoOutlined } from "@mui/icons-material";
import { utils } from "ethers";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { prettifySeconds } from "@fantohm/shared-web3";
import { OneIcon, FHMBanner } from "@fantohm/shared/images";
import { formatCurrency } from "@fantohm/shared-helpers";
import BlueChip from "../../../assets/icons/blue-chip.svg";
import { RootState } from "../../store";
import { useInstantPools } from "../../hooks/use-instant-pools";
import style from "./pools-page.module.scss";

const numFormatter = (num: number, withDollar = true, precision = 2) => {
  let mid = "";
  if (num > 999 && num < 1000000) {
    mid = (num / 1000).toFixed(precision) + "k"; // convert to k for number from > 1000 < 1 million
  } else if (num > 999999 && num < 1000000000) {
    mid = (num / 1000000).toFixed(precision) + "m"; // convert to m for number from > 1 million < 1 billion
  } else if (num > 999999999) {
    mid = (num / 1000000000).toFixed(precision) + "b"; // convert to b for number from > 1 billion
  } // if value < 1000, nothing to do
  else mid = num.toFixed(precision);
  return (withDollar ? "$" : "") + mid;
};

export const PoolsPage = (): JSX.Element => {
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const navigate = useNavigate();
  const { pools } = useInstantPools();

  const allPools = pools.map((x) => ({
    ...x,
    imageUrl: OneIcon,
    coverUrl: FHMBanner,
    tvl: 879620,
    fee24h: 1770,
    position: 0,
    contractAddress: "0x8e411968047b4b844a102ee29e4818ba7eff226c",
    bestOffer: utils.parseEther("5.55"),
  }));

  return (
    <Container className={style["poolsPageContainer"]} maxWidth={`xl`}>
      <>
        <Box className="flex fr fj-sb ai-c">
          <h1>Vaults overview</h1>
        </Box>
        <Box sx={{ mt: "3em" }}>
          <Grid item container columnSpacing={2} rowSpacing={4}>
            {allPools.map((pool, index) => (
              <Grid item xs={12} sm={12} md={4} order={{ lg: 1 }} key={index}>
                <Box
                  sx={{
                    width: "95%",
                    margin: "auto",
                    borderRadius: "30px",
                    boxShadow: "0 0 10px #7e9aa92b",
                    background: themeType === "light" ? "white" : "#1B2023",
                  }}
                >
                  <Box
                    sx={{
                      height: "90px",
                      borderTopLeftRadius: "20px",
                      borderTopRightRadius: "20px",
                      background: `url(${pool.coverUrl})`,
                      backgroundPositionY: "40%",
                      backgroundSize: "cover",
                      backgroundRepeat: "none",
                    }}
                  />
                  <Box className="flex fc ai-c">
                    <img
                      src={pool.imageUrl}
                      alt="image"
                      style={{
                        width: "90px",
                        height: "90px",
                        background: "gray",
                        marginTop: "-30px",
                        borderRadius: "20px",
                        border: "4px solid white",
                      }}
                    />
                    <Box className="flex fr ai-c">
                      <h3>{pool.name}</h3>
                      <img
                        src={BlueChip}
                        style={{ width: "fit-content", marginLeft: "5px" }}
                        alt="blue-chip"
                      />
                    </Box>
                  </Box>
                  <Box className="flex fr ai-c fj-sb" sx={{ px: "40px", mt: "20px" }}>
                    <Box>
                      <Typography fontSize="14px" sx={{ color: "gray" }}>
                        TVL
                      </Typography>
                      <Typography fontSize="18px">{numFormatter(pool.tvl)}</Typography>
                    </Box>
                    <Box>
                      <Typography
                        fontSize="14px"
                        sx={{ color: "gray", textAlign: "right" }}
                      >
                        APR
                      </Typography>
                      <Typography fontSize="18px" sx={{ textAlign: "right" }}>
                        {pool.fee / 100}%
                      </Typography>
                    </Box>
                  </Box>
                  <Box className="flex fr ai-c fj-sb" sx={{ px: "40px", mt: "20px" }}>
                    <Box>
                      <Typography fontSize="14px" sx={{ color: "gray" }}>
                        Loan Duration
                      </Typography>
                      <Typography fontSize="18px">
                        {prettifySeconds(pool.duration)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography
                        fontSize="14px"
                        sx={{ color: "gray", textAlign: "right" }}
                      >
                        Position
                      </Typography>
                      <Typography fontSize="18px" sx={{ textAlign: "right" }}>
                        {formatCurrency(pool.position, 2)}
                      </Typography>
                    </Box>
                  </Box>
                  <Box
                    className="flex fr"
                    sx={{
                      margin: "20px",
                      padding: "20px",
                      borderRadius: "20px",
                      background: "#374FFF13",
                      color: "#374FFF",
                    }}
                  >
                    <InfoOutlined fontSize="small" sx={{ m: "2px" }} />
                    <Typography fontSize="14px">
                      Provide ETH in to this pool to earn platform fees on {pool.name}{" "}
                      loans
                    </Typography>
                  </Box>
                  <Button
                    onClick={() => navigate(`/pool/${pool.pid}`)}
                    variant="contained"
                    sx={{
                      width: "calc(100% - 40px)",
                      m: "20px",
                      mt: "0px",
                      color: "white",
                      background: "#374FFF",
                    }}
                  >
                    Supply
                  </Button>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>
      </>
    </Container>
  );
};

export default PoolsPage;
