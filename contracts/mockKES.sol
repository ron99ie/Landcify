// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MockKES is ERC20,Ownable{
    constructor() ERC20("Mock Kenya Shillings","M-KES") Ownable(msg.sender){}

    function mint(address to,uint256 amount) external onlyOwner {
        _mint(to,amount);
    }
}
    
