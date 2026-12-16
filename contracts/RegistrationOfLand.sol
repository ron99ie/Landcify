// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.20;

contract Register{

    address immutable public registrar;
    address public escrow;

    struct Registered{
        address owner;
        bytes32 hashValue;
    }

    constructor (){
        registrar = msg.sender;
    }

    error RegistrarAccessOnly();
    error AlreadyRegistered();
    error AlreadyHashed();
    error InvalidOwner();
    error EmptyHash();
    error TitleDoesnotExist();
    error CannotTransferOwnership();
    error UnableToLock();
    error  UnableToUnlock();
    error AlreadyLocked();
    error AlreadyUnlocked();
    error InvalidAddress();

    mapping(string => Registered) public reg;
    mapping(string =>bool) public islocked;

    modifier onlyRegistrar {
        if(msg.sender!=registrar && msg.sender != escrow){
            revert RegistrarAccessOnly();
        }
        _;
    }

    event SuccessfulRegistration(string titleNo,address _owner,bytes32 _hashValue);
    event OwnerTransfer(string titleNo,address from, address to, bytes32 newHashValue);

    function register(string memory titleNo,address _owner,bytes32 _hashValue) public onlyRegistrar{
        if(reg[titleNo].owner != address(0)){
            revert AlreadyRegistered();
        }

        if(reg[titleNo].hashValue!=bytes32(0)){
            revert AlreadyHashed();
        }

        if(_owner == address(0)){
            revert InvalidOwner();
        }

        if(_hashValue == bytes32(0)){
            revert EmptyHash();
        }

        reg[titleNo] = Registered(_owner,_hashValue);

        emit SuccessfulRegistration(titleNo,_owner,_hashValue);
    }

    function confirmHash(string memory titleNo,bytes32 _hashValue) public view returns(bool){
        return reg[titleNo].owner != address(0) && reg[titleNo].hashValue == _hashValue;
    }

    function transferOwnership(string memory titleNo,address newOwner,bytes32 newHash) public onlyRegistrar{
        if(reg[titleNo].owner == address(0) && reg[titleNo].hashValue == bytes32(0)){
            revert TitleDoesnotExist();
        }

        if(newOwner == address(0)){
            revert InvalidOwner();
        }

        if(newHash == bytes32(0)){
            revert EmptyHash();
        }

        if(islocked[titleNo]==false){
            revert CannotTransferOwnership();
        }

        emit OwnerTransfer(titleNo,reg[titleNo].owner,newOwner,newHash);

        reg[titleNo].owner = newOwner;
        reg[titleNo].hashValue = newHash;
        islocked[titleNo] = false;

    }

    function lock(string memory titleNo) public onlyRegistrar{
        if(reg[titleNo].owner==address(0) || reg[titleNo].hashValue == bytes32(0)){
            revert UnableToLock();
        }

        if(islocked[titleNo] == true){
            revert AlreadyLocked();
        }

        islocked[titleNo] = true;
    }
    
    function unlock(string memory titleNo) public onlyRegistrar{
        if(reg[titleNo].owner==address(0) || reg[titleNo].hashValue == bytes32(0)){
            revert UnableToUnlock();
        }

        if(islocked[titleNo] == false){
            revert AlreadyUnlocked();
        }

        islocked[titleNo] = false;
    }

    function setEscrow(address _escrow) external onlyRegistrar{
        if(_escrow == address(0)){
            revert InvalidAddress();
        }

        escrow = _escrow;

    }
}