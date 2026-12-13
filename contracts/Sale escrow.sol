// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.20;

contract SaleEscrow{

    address public immutable tokenAddress;
    address public immutable registerAddress;
    address public immutable officer;

    constructor (address _tokenAddress,address _registerAddress){
        tokenAddress = _tokenAddress;
        registerAddress = _registerAddress;
        officer = msg.sender;
    }

    error OfficerAccessOnly();

    modifier onlyOfficer {
        if(msg.sender != officer){
            revert OfficerAccessOnly();
        }
        _;
    }

    function createDeal(string memory titleNo,address buyer,address sellers,uint256 sharesBps,uint256 price) public onlyOfficer{

    }
}