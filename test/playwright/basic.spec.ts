import basicSetup from "../wallet-setup/basic.setup"
import { testWithSynpress } from '@synthetixio/synpress'
import { MetaMask, metaMaskFixtures } from '@synthetixio/synpress/playwright'
import { symlink } from "fs"
import { rpc } from "viem/utils"

const test = testWithSynpress(metaMaskFixtures(basicSetup))
const expect = test.expect

test('has title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/TSender/)
})

test("should show the  airdrop form when connected, therwise, not", async ({ page, context, metamaskPage, extensionId }) => {
  await page.goto('/')
  await expect(page.getByText("Please connect")).toBeVisible()

  const metamask = new MetaMask(context, metamaskPage, basicSetup.walletPassword, extensionId)
  await page.getByTestId('rk-connect-button').click()
  await page.getByTestId('rk-wallet-option-io.metamask').waitFor({
    state: 'visible',
    timeout: 30000
  })
  await page.getByTestId('rk-wallet-option-io.metamask').click()
  await metamask.connectToDapp()

  const customNetwork = {
    name: 'Anvil',
    rpcUrl: 'http://localhost:8545',
    chainId: 31337,
    symbol: 'ETH'
  }
  await metamask.addNetwork(customNetwork)

  await expect(page.getByText("Token Adress")).toBeVisible()
})

