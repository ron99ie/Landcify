import {expect} from "chai";
import {network} from "hardhat";

const {ethers} = await network.create();

describe("Register", function(){
    const title = "NAIROBI/BLOCK 12/345";
    const hash = ethers.sha256(ethers.toUtf8Bytes("deed v1"));

    it("reject a caller who is not the registrar", async function (){
        const [registrar,owner,stranger] = await ethers.getSigners();
        const registr= await ethers.deployContract("Register");

        await expect(registr.connect(stranger).register(title,owner.address,hash)).to.be.revertedWithCustomError(registr,"RegistrarAccessOnly");
    });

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
});