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
    error EmptyBuyer();
    error EmptyTitle();
    error EmptySeller();
    error LengthMismatch();
    error InvalidShareSum();
    error ZeroPrice();

    event DealCreated(uint256 indexed dealId,string titleNo,address buyer,address[] sellers,uint256[] sharesBps,uint256 price);

    modifier onlyOfficer {
        if(msg.sender != officer){
            revert OfficerAccessOnly();
        }
        _;
    }

    enum Status {
        none,
        created
    }

    struct Deal {

        string titleNo;
        address buyer;
        address[] sellers;
        uint256[] sharesBps;
        uint256 price;
        Status status;

    }

    uint256 public dealId;

    mapping(uint256 =>Deal) private record;

    function createDeal(string calldata titleNo,address buyer,address[] calldata sellers,uint256[] calldata sharesBps,uint256 price) public onlyOfficer returns(uint256){

        uint256 total;

        if(sellers.length !=sharesBps.length){
            revert LengthMismatch();
        }

        if(sellers.length == 0){
            revert EmptySeller();
        }

        for(uint256 i =0;i<sharesBps.length;i++){
            
            total += sharesBps[i];
        }

        if(total !=10000){
            revert InvalidShareSum();
        }

        if(price <=0){
            revert ZeroPrice();
        }

        if(buyer == address(0)){
            revert EmptyBuyer();
        }

        if(bytes(titleNo).length == 0){
            revert EmptyTitle();
        }

        dealId +=1;

        record[dealId]=Deal(titleNo,buyer,sellers,sharesBps,price,Status.created);

        emit DealCreated(dealId,titleNo,buyer, sellers,sharesBps,price);
        
        return dealId;
    }

    function getDeal(uint256 id) public view returns(Deal memory){
        return record[id];
    }
}