import { expect, test } from "../fixtures/saucedemo.fixture";
import { SauceSocialLinksPage } from "../../pages/saucedemo/SauceSocialLinksPage";
import { loadSauceDemoSocialLinks } from "../../utils/saucedemo/socialLinksProvider";

const SOCIAL_LINKS = loadSauceDemoSocialLinks();

// Se interceptan los sitios externos para no depender de su disponibilidad
const EXTERNAL_SOCIAL_HOSTS =
  /^https:\/\/([a-z0-9-]+\.)?(x|twitter|facebook|linkedin)\.com\//;

test.describe(
  "SauceDemo - Enlaces a redes sociales",
  { tag: ["@saucedemo", "@social"] },
  () => {
    test.beforeEach(async ({ context }) => {
      await context.route(EXTERNAL_SOCIAL_HOSTS, (route) =>
        route.fulfill({
          status: 200,
          contentType: "text/html",
          body: "<html><body>Sitio externo simulado</body></html>",
        }),
      );
    });

    for (const link of SOCIAL_LINKS) {
      test(`el enlace de ${link.network} apunta al destino esperado y abre una pestaña nueva`, async ({
        page,
        authenticatedInventoryPage,
      }) => {
        const footer = new SauceSocialLinksPage(page);
        const expectedHref = link.expectedHref;

        await test.step("Verifica destino y atributos del enlace", async () => {
          await expect(footer.getLink(link.network)).toBeVisible();
          expect(await footer.getHref(link.network)).toMatch(expectedHref);
          expect(await footer.getTarget(link.network)).toBe("_blank");
        });

        await test.step("Abre el enlace y verifica la pestaña nueva", async () => {
          const popup = await footer.openSocialLink(link.network);
          await expect(popup).toHaveURL(expectedHref);
          expect(page.context().pages()).toHaveLength(2);
          await popup.close();
        });

        await test.step("Vuelve a SauceDemo", async () => {
          await page.bringToFront();
          await expect(page).toHaveURL(/inventory\.html/);
          await authenticatedInventoryPage.waitUntilLoaded();
          expect(page.context().pages()).toHaveLength(1);
        });
      });
    }
  },
);