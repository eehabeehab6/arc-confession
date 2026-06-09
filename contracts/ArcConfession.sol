// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Anonymous confession board: pay a small fee to post; others can react (pay to boost).
contract ArcConfession {
    uint256 public postFee = 1e17;
    address public owner;
    struct Confession { bytes32 pseudonym; string text; uint256 hearts; uint256 createdAt; }
    Confession[] public confessions;
    event Posted(uint256 indexed id, string text);
    event Hearted(uint256 indexed id, uint256 hearts);
    constructor() { owner = msg.sender; }
    function post(string calldata text) external payable {
        require(msg.value == postFee, "Fee 0.1 USDC");
        bytes32 pseudo = keccak256(abi.encodePacked(msg.sender, block.timestamp));
        confessions.push(Confession(pseudo, text, 0, block.timestamp));
        (bool ok,) = payable(owner).call{value: msg.value}(""); require(ok,"f");
        emit Posted(confessions.length-1, text);
    }
    function heart(uint256 id) external { confessions[id].hearts++; emit Hearted(id, confessions[id].hearts); }
    function getRecent(uint256 count) external view returns (Confession[] memory) {
        uint256 len = confessions.length; uint256 n = count > len ? len : count;
        Confession[] memory result = new Confession[](n);
        for (uint256 i=0;i<n;i++) result[i] = confessions[len-n+i];
        return result;
    }
    function setFee(uint256 f) external { require(msg.sender==owner,"no"); postFee=f; }
    function total() external view returns (uint256) { return confessions.length; }
}