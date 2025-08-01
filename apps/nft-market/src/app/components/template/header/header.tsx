import { MouseEvent, useEffect, useState } from "react";
import {
  AppBar,
  Box,
  Button,
  Container,
  IconButton,
  Menu,
  SxProps,
  Theme,
  Toolbar,
  Tooltip,
  Popover,
  Typography,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import { enabledNetworkIds, useWeb3Context } from "@fantohm/shared-web3";
import styles from "./header.module.scss";
import UserMenu from "./user-menu";
import { RootState } from "../../../store";
import NotificationMenu from "./notification-menu";
import logoDarkMode from "../../../../assets/images/logo-darkmode.svg";
import logoLightMode from "../../../../assets/images/logo-lightmode.svg";
import ArrowTopRight from "../../../../assets/images/arrow-top-right.png";
import ArrowDown from "../../../../assets/icons/arrow-down.svg";
import ArrowDownWhite from "../../../../assets/icons/arrow-down-white.svg";
import ArrowTopRightWhite from "../../../../assets/images/arrow-top-right-white.png";
import Indacoin from "../../../../assets/images/indacoin.png";
import Fantohm from "../../../../assets/images/fantohm.png";
import { HashLink as Link } from "react-router-hash-link";
import { useSelector } from "react-redux";
import { useRentalDebug } from "../../../hooks/use-rental-debug";

type PageParams = {
  sx?: SxProps<Theme> | undefined;
  comingSoon?: boolean;
};

type Page = {
  title: string;
  params?: PageParams;
  href?: string;
  hash?: string;
  tooltip?: string;
  external?: boolean;
  children?: PageMenu[];
};

type PageMenu = {
  title: string;
  href: string;
  tooltip?: string;
  external: boolean;
};

const pages: Page[] = [
  {
    title: "Lend",
    children: [
      { title: "All NFTs", href: "/lend", external: false, tooltip: "Earn interest" },
      { title: "All Loans", href: "/loans", external: false },
      {
        title: "Collections",
        href: "/collections",
        external: false,
        tooltip: "Earn interest",
      },
      // { title: "NFT Pools", href: "/pools", external: false },
    ],
  },
  { title: "Borrow", href: "/borrow", tooltip: "Get liquidity" },
  {
    title: "Rent",
    href: "/rent?rental-debug=true",
    tooltip:
      "Experience NFTs without the long-term commitment. Rent NFTs from our collection and enjoy them for a limited time",
  },
  {
    title: "Referral",
    href: "/referral",
    tooltip:
      "Invite friends and earn credit! Share your referral link and get credit when your friends make a purchase",
  },
  {
    title: "Resources",
    children: [
      { title: "Help", href: "https://liqdnft.com/help", external: true },
      {
        title: "Tutorials",
        href: "https://www.liqdnft.com/topics/getting-started",
        external: true,
      },
      { title: "Suggestions", href: "https://liqd.nolt.io", external: true },
      { title: "Blog", href: "https://liqdnft.com/blog", external: true },
    ],
  },
];

export const Header = (): JSX.Element => {
  const { connected, chainId } = useWeb3Context();
  const allowedChain = chainId && enabledNetworkIds.includes(chainId);
  const [anchorElNav, setAnchorElNav] = useState<null | HTMLElement>(null);
  const [anchorBuyUSDB, setAnchorBuyUSDB] = useState<HTMLButtonElement | null>(null);
  const [anchorElMenu, setAnchorElMenu] = useState<HTMLButtonElement | null>(null);
  const [anchorTitle, setAnchorTitle] = useState("");
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const isRentalDebug = useRentalDebug();

  const handleOpenNavMenu = (event: MouseEvent<HTMLElement>) =>
    setAnchorElNav(event.currentTarget);

  const handleCloseNavMenu = () => setAnchorElNav(null);

  const menuDrop = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorElMenu(event.currentTarget);
    setAnchorTitle(event.currentTarget.innerText.trim());
  };

  // const handleClickBuyUSDB = (event: React.MouseEvent<HTMLButtonElement>) =>
  //   setAnchorBuyUSDB(event.currentTarget);

  const handleCloseBuyUSDB = () => setAnchorBuyUSDB(null);

  const closeElMenu = () => {
    setAnchorElMenu(null);
    setAnchorTitle("");
  };

  const openInNewTab = (url: string) => {
    if (!url) return;

    const newWindow = window.open(url, "_blank", "noopener,noreferrer");
    closeElMenu();
    if (newWindow) newWindow.opener = null;
  };

  useEffect(() => {
    const handleScroll = () => setAnchorBuyUSDB(null);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <AppBar position="static" color="transparent" elevation={0}>
      <Container maxWidth="xl" sx={{ pt: { xs: "1rem", md: "2.5rem" } }}>
        <Toolbar disableGutters>
          <Typography
            noWrap
            component="div"
            sx={{
              mr: { xs: "0", md: "10px" },
              display: { xs: "none", md: "flex" },
              alignItems: "center",
              fontSize: "28px",
              minWidth: "70px",
            }}
            className={styles["mainLogo"]}
          >
            <Link to="/">
              <img
                src={themeType === "light" ? logoLightMode : logoDarkMode}
                alt="liqd logo"
                style={{ height: "1.5em" }}
              />
            </Link>
          </Typography>

          <Box
            sx={{
              flexGrow: 1,
              display: { xs: "flex", md: "none" },
              maxWidth: { xs: "48px" },
              mr: { xs: "20px;" },
            }}
          >
            <IconButton
              size="large"
              aria-label="account of current user"
              aria-controls="menu-appbar"
              aria-haspopup="true"
              onClick={handleOpenNavMenu}
              color="inherit"
            >
              <MenuIcon />
            </IconButton>
            <Menu
              id="menu-appbar"
              anchorEl={anchorElNav}
              anchorOrigin={{
                vertical: "bottom",
                horizontal: "left",
              }}
              keepMounted
              transformOrigin={{
                vertical: "top",
                horizontal: "left",
              }}
              className={`${styles["navWrap"]}`}
              open={Boolean(anchorElNav)}
              onClose={handleCloseNavMenu}
              sx={{ display: { xs: "block", md: "none" } }}
              disableScrollLock={true}
            >
              {pages.map((page: Page, index: number) => {
                if (!isRentalDebug && page.title === "Rent") {
                  return <></>;
                }

                const children = (
                  <Typography
                    textAlign="center"
                    style={{ opacity: page?.params?.comingSoon ? 0.2 : 1 }}
                  >
                    {page.tooltip ? (
                      <Tooltip title={page.tooltip} placement="right">
                        <Button style={{ width: "100%" }}>{page.title}</Button>
                      </Tooltip>
                    ) : (
                      <Button style={{ width: "100%" }}>{page.title}</Button>
                    )}
                  </Typography>
                );

                return page.external ? (
                  <a
                    href={page.href}
                    onClick={handleCloseNavMenu}
                    key={page.title}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {children}
                  </a>
                ) : (page?.children || []).length > 0 ? (
                  (page?.children || []).map((childPage: PageMenu, subIndex: number) => {
                    const content = childPage?.external ? (
                      <a
                        style={{
                          color: `${themeType === "light" ? "black" : "white"}`,
                          padding: "16px 48px",
                          textAlign: "center",
                        }}
                        href={childPage?.href}
                        target="_blank"
                        rel="noreferrer"
                        key={`header-sub-link-${index}-${subIndex}`}
                      >
                        {childPage.title}
                      </a>
                    ) : (
                      <Link
                        to={{ pathname: childPage.href || "#" }}
                        style={{
                          color: `${themeType === "light" ? "black" : "white"}`,
                          padding: "16px 48px",
                          textAlign: "center",
                        }}
                        key={`header-sub-link-${index}-${subIndex}`}
                        onClick={handleCloseNavMenu}
                      >
                        {childPage.title}
                      </Link>
                    );
                    return childPage?.tooltip ? (
                      <Tooltip
                        key={`header-sub-link-${index}-${subIndex}`}
                        title={childPage.tooltip}
                        placement="right"
                      >
                        {content}
                      </Tooltip>
                    ) : (
                      content
                    );
                  })
                ) : (
                  <Link
                    to={{ pathname: page.href || "", hash: page.hash }}
                    onClick={handleCloseNavMenu}
                    key={page.title}
                  >
                    {children}
                  </Link>
                );
              })}
            </Menu>
          </Box>
          <Typography
            component="div"
            sx={{ flexGrow: 1, display: { xs: "flex", md: "none" } }}
            className={styles["mainLogo"]}
          >
            <Link to="/">
              <img
                src={themeType === "light" ? logoLightMode : logoDarkMode}
                style={{ height: "1.5em" }}
                alt="liqd logo"
              />
            </Link>
          </Typography>
          <Box
            sx={{
              flexGrow: 1,
              display: { xs: "none", md: "flex" },
              justifyContent: "flex-start",
              alignItems: "center",
              flexDirection: "row",
            }}
          >
            <Box sx={{ display: "flex", flexDirection: "row" }}>
              {pages.map((page: Page, index: number) => {
                if (!isRentalDebug && page.title === "Rent") {
                  return <></>;
                }

                const children = page.tooltip ? (
                  <Tooltip title={page.tooltip} key={`header-link-${index}`}>
                    <Button style={{ padding: "1em 1.25em" }}>{page.title}</Button>
                  </Tooltip>
                ) : (
                  <>
                    <Button
                      style={{ padding: "1em 1.25em" }}
                      key={`header-link-${index}`}
                      onClick={menuDrop}
                    >
                      {page.title}
                      {(page?.children || []).length > 0 && (
                        <>
                          &nbsp;
                          <img
                            style={{ paddingTop: "1px", marginLeft: "3px" }}
                            width="12px"
                            src={themeType === "light" ? ArrowDown : ArrowDownWhite}
                            alt="arrow-down"
                          />
                        </>
                      )}
                    </Button>
                    <Popover
                      open={Boolean(anchorElMenu) && anchorTitle === page.title}
                      anchorEl={anchorElMenu}
                      onClose={closeElMenu}
                      anchorOrigin={{
                        vertical: "bottom",
                        horizontal: "left",
                      }}
                      disableScrollLock={true}
                    >
                      <Box sx={{ display: "flex", flexDirection: "column" }}>
                        {(page?.children || []).length > 0 &&
                          (page?.children || []).map(
                            (childPage: PageMenu, subIndex: number) => {
                              const content = childPage?.external ? (
                                <a
                                  style={{
                                    color: `${themeType === "light" ? "black" : "white"}`,
                                    marginBottom: `${
                                      subIndex < (page?.children || [])?.length - 1
                                        ? "10px"
                                        : "0"
                                    }`,
                                  }}
                                  href={childPage?.href}
                                  target="_blank"
                                  rel="noreferrer"
                                  key={`header-sub-link-${index}-${subIndex}`}
                                  onClick={() => openInNewTab(childPage?.href || "")}
                                >
                                  {childPage.title}
                                </a>
                              ) : (
                                <Link
                                  to={{ pathname: childPage.href || "#" }}
                                  style={{
                                    color: `${themeType === "light" ? "black" : "white"}`,
                                    marginBottom: "5px",
                                  }}
                                  onClick={closeElMenu}
                                  key={`header-sub-link-${index}-${subIndex}`}
                                >
                                  {childPage.title}
                                </Link>
                              );
                              return childPage?.tooltip ? (
                                <Tooltip
                                  key={`header-sub-link-${index}-${subIndex}`}
                                  title={childPage.tooltip}
                                  placement="right"
                                >
                                  {content}
                                </Tooltip>
                              ) : (
                                content
                              );
                            }
                          )}
                      </Box>
                    </Popover>
                  </>
                );

                return (
                  <Typography
                    key={`btn-${page.title}-${index}`}
                    textAlign="center"
                    style={{ opacity: page?.params?.comingSoon ? 0.2 : 1 }}
                  >
                    {page.external ? (
                      <a href={page.href} target="_blank" rel="noreferrer">
                        {children}
                      </a>
                    ) : page.href ? (
                      <Link to={{ pathname: page.href, hash: page.hash }}>
                        {children}
                      </Link>
                    ) : (
                      // eslint-disable-next-line react/jsx-no-useless-fragment
                      <>{children}</>
                    )}
                  </Typography>
                );
              })}
              <Popover
                id="buy-usdb"
                open={!!anchorBuyUSDB}
                anchorEl={anchorBuyUSDB}
                onClose={handleCloseBuyUSDB}
                disableScrollLock={true}
                anchorOrigin={{
                  vertical: "bottom",
                  horizontal: "left",
                }}
                PaperProps={{ style: { padding: "0px" } }}
              >
                <a
                  href="https://indacoin.io/buy-usd%20balance-with-card"
                  target="_blank"
                  rel="noreferrer"
                  className={styles["buyLink"]}
                  style={{ color: themeType === "light" ? "black" : "white" }}
                >
                  <span>
                    <img src={Indacoin} alt="indacoin" />
                    Buy on &nbsp;<u>indacoin.io</u>
                  </span>
                  <img
                    src={themeType === "light" ? ArrowTopRight : ArrowTopRightWhite}
                    alt="arrow-top-right"
                  />
                </a>
                <a
                  href="https://app.fantohm.com/#/dex"
                  target="_blank"
                  rel="noreferrer"
                  className={styles["buyLink"]}
                  style={{ color: themeType === "light" ? "black" : "white" }}
                >
                  <span>
                    <img src={Fantohm} alt="fantohm" />
                    Buy on &nbsp;<u>fantohm.com</u>
                  </span>
                  <img
                    src={themeType === "light" ? ArrowTopRight : ArrowTopRightWhite}
                    alt="arrow-top-right"
                  />
                </a>
              </Popover>
            </Box>
          </Box>
          <NotificationMenu />
          <UserMenu />
        </Toolbar>
      </Container>
      {!allowedChain && connected && (
        <div className={styles["errorNav"]}>
          Network unsupported. Please change to one of: [Fantom, Ethereum]
        </div>
      )}
    </AppBar>
  );
};
