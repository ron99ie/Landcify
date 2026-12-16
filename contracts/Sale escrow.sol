// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract SaleEscrow is ReentrancyGuard{

    address public immutable tokenAddress;
    address public immutable registerAddress;
    address public immutable officer;

    constructor (address _tokenAddress,address _registerAddress){
        tokenAddress = _tokenAddress;
        registerAddress = _registerAddress;
        officer = msg.sender;
        token = IERC20(_tokenAddress);
    }

    error OfficerAccessOnly();
    error EmptyBuyer();
    error EmptyTitle();
    error EmptySeller();
    error LengthMismatch();
    error InvalidShareSum();
    error ZeroPrice();
    error BuyerAccessOnly();
    error DealMustBeCreated();
    error TransferFailed();
    error AlreadyFunded();
    error DealDoesntExist();
    error MustBeFunded();
    error DealClosed();
    error DealFrozen();
    error DealUnfrozen();

    event DealCreated(uint256 indexed dealId,string titleNo,address buyer,address[] sellers,uint256[] sharesBps,uint256 price);
    event Funded(uint256 dealId,address buyer,uint256 amount);
    event Released(uint256 dealId,address[] to,uint256 amount, uint256[] shares);
    event Frozen(uint256 _dealId);
    event Unfrozen(uint256 _dealId);

    modifier onlyOfficer {
        if(msg.sender != officer){
            revert OfficerAccessOnly();
        }
        _;
    }

    modifier notClosed(uint256 _dealId) {
        Status s = record[_dealId].status;

        if(s == Status.released || s == Status.refunded || s == Status.cancelled){
            revert DealClosed();
        }
        _;
    }

    enum Status {
        none,
        created,
        funded,
        released,
        refunded,
        cancelled,
        frozen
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
    IERC20 public immutable token;
    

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

    function fund(uint256 _dealId) external notClosed(_dealId) {
        if(_dealId == 0 || _dealId > dealId){
            revert DealDoesntExist();
        }

        
        if(msg.sender !=record[_dealId].buyer){
            revert BuyerAccessOnly();
        }

        if(record[_dealId].status == Status.funded){
            revert AlreadyFunded();
        }
        
        if(record[_dealId].status != Status.created){
            revert DealMustBeCreated();

        }

        record[_dealId].status = Status.funded;

        bool success = token.transferFrom(msg.sender,address(this),record[_dealId].price);
        if(!success){
            revert TransferFailed();
        }

        emit Funded(_dealId,record[_dealId].buyer,record[_dealId].price);

    }

    function confirm(uint256 _dealId) public notClosed(_dealId) onlyOfficer nonReentrant{
        
        uint256 totalPaid;
        if(record[_dealId].status == Status.frozen){
            revert DealFrozen();
        }

        if(record[_dealId].status != Status.funded){
            revert MustBeFunded();
        }

        record[_dealId].status = Status.released;

        for(uint256 i = 0;i<record[_dealId].sellers.length;i++){
            uint256 total = record[_dealId].price*(record[_dealId].sharesBps[i])/10000;
            
            totalPaid+=total;

            token.transfer(record[_dealId].sellers[i],total);
        }

        uint256 leftover = record[_dealId].price - totalPaid;

        if(leftover>0){
            token.transfer(record[_dealId].sellers[0],leftover);
        }

        emit Released(_dealId,record[_dealId].sellers,record[_dealId].price,record[_dealId].sharesBps);

        
    }

    function refund(uint256 _dealId) public notClosed(_dealId) onlyOfficer nonReentrant{
        if(record[_dealId].status == Status.frozen){
            revert DealFrozen();
        }

        if(record[_dealId].status != Status.funded){
            revert MustBeFunded();
        }

        record[_dealId].status = Status.refunded;

        token.transfer(record[_dealId].buyer,record[_dealId].price);
    }

    function cancel(uint256 _dealId) public notClosed(_dealId) onlyOfficer{
        if(record[_dealId].status != Status.created){
            revert DealMustBeCreated();
        }

        record[_dealId].status = Status.cancelled;
    }

    function freeze(uint256 _dealId) public notClosed(_dealId) onlyOfficer{
        if (record[_dealId].status != Status.funded) {
            revert MustBeFunded();
        }

        record[_dealId].status = Status.frozen;

        emit Frozen(_dealId);
    }

    function unfreeze(uint256 _dealId) public notClosed(_dealId) onlyOfficer{
        if(record[_dealId].status != Status.frozen){
            revert DealUnfrozen();
        }

        record[_dealId].status = Status.funded;

        emit Unfrozen(_dealId);
        
    }
    
}