"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { ConnectButton } from "./ConnectButton";

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const ABI = [
  { name: "post", type: "function", stateMutability: "payable", inputs: [{ name: "text", type: "string" }], outputs: [] },
  { name: "heart", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "pseudonym", type: "bytes32" }, { name: "text", type: "string" }, { name: "hearts", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "postFee", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

export default function App() {
  const { address, isConnected } = useAccount();
  const [text, setText] = useState("");
  const { data: total, refetch: rTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: fee } = useReadContract({ address: ADDR, abi: ABI, functionName: "postFee" });
  const { data: recent, refetch: rR } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)] });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if(!isSuccess) return; rTotal(); rR(); reset(); setText(""); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">🤫</span><span className="font-bold text-lg">Arc Confession</span><span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded-full">{total?.toString() ?? "0"} secrets</span></div>
        <ConnectButton />
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-purple-400 to-fuchsia-500 bg-clip-text text-transparent">Confessions 🤫</h1><p className="text-gray-400 text-sm mt-1">Share a secret anonymously</p></div>
        {busy && <div className="text-center text-sm text-purple-400 bg-purple-500/10 border border-purple-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet..." : "Processing..."}</div>}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-3">
          <textarea value={text} onChange={e=>setText(e.target.value)} rows={3} placeholder="My anonymous confession..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500 resize-none" />
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"post",args:[text],value:fee??parseEther("0.1")})} disabled={!isConnected||busy||!text} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"...":"🤫 Confess (0.1 USDC)"}</button>
        </div>
        <div className="space-y-2">{recent?.slice().reverse().map((c,i)=><div key={i} className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-3"><p className="text-sm text-gray-300">{c.text}</p><button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"heart",args:[BigInt(Number(total)-1-i)]})} disabled={busy} className="text-xs text-purple-400 hover:underline mt-1">❤️ {c.hearts.toString()}</button></div>)}</div>
        {(!recent || recent.length===0) && <p className="text-center text-gray-600 py-8">No confessions yet. Be the first 🤫</p>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
