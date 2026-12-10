// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.34;

contract LandRegistry{

    address immutable public registrar;

    constructor (){
        registrar = msg.sender;
    }

    struct Title{
        address owner;
        bytes32 documentHash;
    }

    mapping (string => Title) public titles;

    error NotRegistrar();
    error InvalidOwner();
    error EmptyHash();
    error AlreadyRegistered(string titleNo);

    modifier onlyRegistrar {
        if(msg.sender!=registrar){
            revert NotRegistrar();
        }
        _;
    }

    event TitleRegistered(string titleNo,address owner,bytes32 documentHash);

    function registerTitle(string memory titleNo, address _owner,bytes32 _documentHash) public onlyRegistrar{
        if(_owner == address(0)){
            revert InvalidOwner();
        }
        if(_documentHash == bytes32(0)){
            revert EmptyHash();
        }
        if(titles[titleNo].owner != address(0)){
            revert AlreadyRegistered(titleNo);
        }
        titles[titleNo] = Title(_owner,_documentHash);

        emit TitleRegistered(titleNo,_owner,_documentHash);
    }

    function verifyDocument(string memory titleNo,bytes32 _documentHash) public view returns(bool){
        return titles[titleNo].documentHash == _documentHash;
    }   

}
