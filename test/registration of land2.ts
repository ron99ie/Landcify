import {expect} from "chai";
import {network} from "hardhat";

const {ethers} = await network.create();

describe("Register", function(){
    const title = "NAIROBI/BLOCK 12/345";
    const hash = ethers.sha256(ethers.toUtf8Bytes("deed v1"));
    const hash1 = ethers.sha256(ethers.toUtf8Bytes("deed v2"));
    const hash2 = ethers.sha256(ethers.toUtf8Bytes("deed v3"));

    //during deployment

    it("reject a caller who is not the registrar", async function (){
        const [registrar,owner,stranger] = await ethers.getSigners();
        const registr= await ethers.deployContract("Register");

        await expect(registr.connect(stranger).register(title,owner.address,hash)).to.be.revertedWithCustomError(registr,"RegistrarAccessOnly");
    });

    //register function

    it("rejects duplicate parcels", async function(){
        const [registrar,owner] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title,owner.address,hash);
        await expect(register.register(title,owner.address,hash)).to.be.revertedWithCustomError(register,"AlreadyRegistered");
    });

    it("reject a zero owner", async function(){
        const register = await ethers.deployContract("Register");

        await expect(register.register(title,ethers.ZeroAddress,hash)).to.be.revertedWithCustomError(register,"InvalidOwner");
    });

    it("reject an empty hash", async function(){
        const[registrar,owner] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await expect( register.register(title,owner.address,ethers.ZeroHash)).to.be.revertedWithCustomError(register, "EmptyHash");
    });

    //confirmHash function

    it("returns true for a registered title with matching hash", async function(){
        const [registrar,owner] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title,owner.address,hash);
        expect(await register.confirmHash(title,hash)).to.equal(true);
    });

    it("returns false for registered title with wrong hash ", async function(){
        const [registrar,owner] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");
        const wrongHash = ethers.sha256(ethers.toUtf8Bytes("title handed"));

        await register.register(title,owner.address,hash);

        expect(await register.confirmHash(title,wrongHash)).to.equal(false);
    });

    it("returns false for an unregistered title",async function(){
        const register = await ethers.deployContract("Register");

        expect(await register.confirmHash("UINT/1029/D",ethers.ZeroHash)).to.equal(false);
    }); 

    //transferOwnership function

    it("transfer ownership and updates parcel hash", async function(){
        const[registrar,owner1,owner2,owner3] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title,owner1.address,hash);
        await register.transferOwnership(title,owner2,hash1);
        expect(await register.confirmHash(title,hash1)).to.equal(true);
        expect(await register.confirmHash(title,hash)).to.equal(false);

        await register.transferOwnership(title,owner3.address,hash2)
        expect(await register.confirmHash(title,hash2)).to.equal(true);
        expect(await register.confirmHash(title,hash1)).to.equal(false);
    });

    it("rejects transfer from a caller who is not the registrar", async function(){
        const [registrar, owner1, owner2, stranger] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title, owner1.address, hash);

        await expect(register.connect(stranger).transferOwnership(title, owner2.address, hash1))
            .to.be.revertedWithCustomError(register, "RegistrarAccessOnly");
    });

    it("rejects transfer to a zero address owner", async function(){
        const [registrar, owner1] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title, owner1.address, hash);

        await expect(register.transferOwnership(title, ethers.ZeroAddress, hash1))
            .to.be.revertedWithCustomError(register, "InvalidOwner");
    });

    it("rejects transfer with an empty hash", async function(){
        const [registrar, owner1, owner2] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title, owner1.address, hash);

        await expect(register.transferOwnership(title, owner2.address, ethers.ZeroHash))
            .to.be.revertedWithCustomError(register, "EmptyHash");
    });

    it("reverts with Title doesnt exist", async function(){
        const[registrar,owner1] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await expect(register.transferOwnership(title,owner1.address,hash)).to.be.revertedWithCustomError(register,"TitleDoesnotExist");
    });

    it("emits OwnershipTransferred events in order across multiple transfers",async function(){
        const[registrar,owner1,owner2,owner3] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title,owner1.address,hash);
        await register.transferOwnership(title,owner2.address,hash1);
        await register.transferOwnership(title,owner3.address,hash2);

        const transferEvents = await register.queryFilter(register.filters.OwnerTransfer());
        const regEvents = await register.queryFilter(register.filters.SuccessfulRegistration());

        const allEvents = [...regEvents,...transferEvents].sort((a,b)=>{
            if(a.blockNumber !== b.blockNumber) return a.blockNumber - b.blockNumber;
            return a.index - b.index;
        });

        expect(allEvents).to.have.lengthOf(3);

        expect(allEvents[0].args[0]).to.equal(title);
        expect(allEvents[0].args[1]).to.equal(owner1.address);
        expect(allEvents[0].args[2]).to.equal(hash);

        expect(allEvents[1].args[0]).to.equal(title);
        expect(allEvents[1].args[1]).to.equal(owner1.address);
        expect(allEvents[1].args[2]).to.equal(owner2.address);
        expect(allEvents[1].args[3]).to.equal(hash1);

        expect(allEvents[2].args[0]).to.equal(title);
        expect(allEvents[2].args[1]).to.equal(owner2.address);
        expect(allEvents[2].args[2]).to.equal(owner3.address);
        expect(allEvents[2].args[3]).to.equal(hash2);
    });

    it("emits OwnerTransfer with all 4 parameters across 2 transfers", async function(){
        const[registrar,owner1,owner2,owner3] = await ethers.getSigners();
        const register = await ethers.deployContract("Register");

        await register.register(title,owner1.address,hash);
        await register.transferOwnership(title,owner2,hash1);
        await register.transferOwnership(title,owner3,hash2);

        const transferEvents = await register.queryFilter(register.filters.OwnerTransfer());

        expect(transferEvents).to.have.lengthOf(2);

        expect(transferEvents[0].args[0]).to.equal(title);
        expect(transferEvents[0].args[1]).to.equal(owner1.address);
        expect(transferEvents[0].args[2]).to.equal(owner2.address);
        expect(transferEvents[0].args[3]).to.equal(hash1);

        expect(transferEvents[1].args[0]).to.equal(title);
        expect(transferEvents[1].args[1]).to.equal(owner2.address);
        expect(transferEvents[1].args[2]).to.equal(owner3.address);
        expect(transferEvents[1].args[3]).to.equal(hash2);
    });
});