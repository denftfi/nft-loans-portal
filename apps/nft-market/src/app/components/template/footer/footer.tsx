import { Box, Container, Toolbar, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import { FooterBar } from "@fantohm/shared-ui-themes";
import style from "./footer.module.scss";
import { discordIcon, instagramIcon, twitterIcon } from "@fantohm/shared/images";

type Page = {
  title: string;
  href: string;
  external?: boolean;
};

export const Footer = (): JSX.Element => {
  const footerItems: Page[] = [
    {
      title: "Audit",
      href: "https://www.liqdnft.com/audit",
      external: true,
    },
    {
      title: "Blog",
      href: "https://liqdnft.com/blog",
      external: true,
    },
    {
      title: "Help",
      href: "https://liqdnft.com/help",
      external: true,
    },
    {
      title: "Suggestions",
      href: "https://liqd.nolt.io",
      external: true,
    },
    {
      title: "Terms",
      href: "https://www.liqdnft.com/terms",
      external: true,
    },
    {
      title: "Privacy",
      href: "https://liqdnft.com/privacy-policy",
      external: true,
    },
    {
      title: "Cookies",
      href: "https://liqdnft.com/cookies",
      external: true,
    },
  ];

  return (
    <FooterBar
      elevation={0}
      position="sticky"
      style={{ marginTop: "auto", zIndex: "0" }}
      className={style["footerBar"]}
    >
      <Container maxWidth="xl" sx={{ my: "2em" }}>
        <Toolbar
          sx={{
            display: "flex",
            justifyContent: { xs: "center", md: "space-between" },
            flexDirection: { xs: "column", md: "row" },
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              width: { xs: "100%", md: "500px" },
              justifyContent: "space-between",
            }}
          >
            {footerItems.map((page: Page, index: number) => {
              return page?.external ? (
                <a
                  href={page.href}
                  target="_blank"
                  rel="noreferrer"
                  key={`footer-link-${index}`}
                  style={{ textAlign: "center", marginBottom: "10px" }}
                >
                  {page.title}
                </a>
              ) : (
                <Link to={page.href} key={`footer-link-${index}`}>
                  {page.title}
                </Link>
              );
            })}
          </Box>
          <Box sx={{ mt: { xs: "20px", md: "0", display: "flex" } }}>
            <Typography textAlign="center" variant="body2" color="white">
              Copyright &copy; 2022. All rights reserved.
            </Typography>
            <a href="https://discord.gg/balanceco" target="_blank" rel="noreferrer">
              <img src={discordIcon} alt="discordIcon" className={style["socialDiv"]} />
            </a>
            <a href="https://twitter.com/liqdnft" target="_blank" rel="noreferrer">
              <img src={twitterIcon} alt="twitterIcon" className={style["socialDiv"]} />
            </a>
            <a href="https://instagram.com/liqdnft" target="_blank" rel="noreferrer">
              <img
                src={instagramIcon}
                alt="instagramIcon"
                className={style["socialDiv"]}
              />
            </a>
          </Box>
        </Toolbar>
      </Container>
    </FooterBar>
  );
};
