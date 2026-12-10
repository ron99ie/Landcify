// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.20;

contract Register{

    address immutable public registrar;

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

    mapping(string => Registered) public reg;

    modifier onlyRegistrar {
        if(msg.sender!=registrar){
            revert RegistrarAccessOnly();
        }
        _;
    }

    event SuccessfulRegistration(string titleNo,address _owner,bytes32 _hashValue);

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
}