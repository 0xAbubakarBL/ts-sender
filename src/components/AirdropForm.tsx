"use client"

import { InputForm } from "@/components/ui/InputField"
import React, { useMemo } from "react"
import { chainsToTSender, tsenderAbi, erc20Abi } from "@/constants"
import { useChainId, useConfig, useAccount, useWriteContract } from "wagmi"
import { readContract, waitForTransactionReceipt, writeContract } from "@wagmi/core"
import { calculateTotal } from "@/utils"

export default function AirdropForm() {
    const [tokenAddress, setTokenAddress] = React.useState('')
    const [recipients, setRecipients] = React.useState('')
    const [amounts, setAmounts] = React.useState('')
    const chainId = useChainId()
    const config = useConfig()
    const account = useAccount()
    const total: number = useMemo(() => calculateTotal(amounts), [amounts])
    const { data: hash, isPending, writeContractAsync } = useWriteContract()

    async function getApprovedAmount(tsenderAddress: string | null): Promise<number> {
        if (!tsenderAddress) {
            alert("Address not found. Please use a supported chain.")
            return 0
        }
        const response = await readContract(config, {
            abi: erc20Abi,
            address: tokenAddress as `0x${string}`,
            functionName: "allowance",
            args: [account.address, tsenderAddress as `0x${string}`]

        })
        return response as number

    }

    async function handleSubmit() {
        console.log("Submitting Airdrop")
        const tSenderAddress = chainsToTSender[chainId]["tsender"]
        const approvedAmount = await getApprovedAmount(tSenderAddress)
        if (approvedAmount < total) {
            const approvedHash = await writeContractAsync({
                abi: erc20Abi,
                address: tokenAddress as `0x${string}`,
                functionName: "approve",
                args: [tSenderAddress as `0x${string}`, BigInt(total)]
            })
            const approvalReceipt = await waitForTransactionReceipt(config, { hash: approvedHash })
            console.log("Approval confirmed", approvalReceipt)
            await writeContractAsync({
                abi: tsenderAbi,
                address: tSenderAddress as `0x${string}`,
                functionName: "airdropERC20",
                args: [
                    tokenAddress,
                    // Comma or new line separated
                    recipients.split(/[,\n]+/).map(addr => addr.trim()).filter(addr => addr !== ''),
                    amounts.split(/[,\n]+/).map(amt => amt.trim()).filter(amt => amt !== ''),
                    BigInt(total),
                ],
            })
        }
        else {
            await writeContractAsync({
                abi: tsenderAbi,
                address: tSenderAddress as `0x${string}`,
                functionName: "airdropERC20",
                args: [
                    tokenAddress,
                    // Comma or new line separated
                    recipients.split(/[,\n]+/).map(addr => addr.trim()).filter(addr => addr !== ''),
                    amounts.split(/[,\n]+/).map(amt => amt.trim()).filter(amt => amt !== ''),
                    BigInt(total),
                ],
            })
        }
    }
    return (
        <div>
            <InputForm
                label="Token Address"
                placeholder="0x"
                value={tokenAddress}
                onChange={e => setTokenAddress(e.target.value)}
            />
            <InputForm
                label="Recipients (comma or new line separated)"
                placeholder="0x123..., 0x456..."
                value={recipients}
                onChange={e => setRecipients(e.target.value)}
                large={true}
            />
            <InputForm
                label="Amounts (wei comma or new line separated)"
                placeholder="100, 200, 300..."
                value={amounts}
                onChange={e => setAmounts(e.target.value)}
                large={true}
            />

            <button
                onClick={handleSubmit}
                className="
                px-6 py-3 
                bg-blue-600 hover:bg-blue-700 
                text-white font-medium 
                rounded-lg 
                transition-all duration-200 
                shadow-md hover:shadow-lg 
                transform hover:-translate-y-0.5 
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50
                active:bg-blue-800
            ">
                Submit
            </button>
        </div>
    )
}