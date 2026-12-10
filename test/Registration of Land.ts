import {expect} from "chai";
import {network} from "hardhat";

const {ethers} = await network.create();

const TITLE = "NAIROBI/BLOCK1/123";

const H = ethers.sha256(ethers.toUtf8Bytes("certificate for NAIROBI/BLOCK1/123"));
const H2 = ethers.sha256(ethers.toUtf8Bytes("a different certificate"));

describe("Register",function(){
    it("set the deployer as the registrar",async function(){
        const [a] = await ethers.getSigners();
        const registry = await ethers.deployContract("Register");
        expect(await registry.registrar()).to.equal(a.address);
        });

    it("stops anyone except the registrar from registering a title", async function(){
        const[,b] = await ethers.getSigners();
        const registry = await ethers.deployContract("Register");
        await expect(registry.connect(b).register(TITLE,b.address,H)).to.be.revertedWithCustomError(registry,"RegistrarAccessOnly");   
     });

     it("registers a title with its owner and hash", async function(){
        const[,b] = await ethers.getSigners();
        const registry = await ethers.deployContract("Register");
        const tx = registry.register(TITLE,b.address,H);

        await expect(tx).to.emit(registry,"SuccessfulRegistration").withArgs(TITLE,b.address,H);

        const t = await registry.reg(TITLE);

        expect(t.owner).to.equal(b.address);
        expect(t.hashValue).to.equal(H);
     });

     it("doesnt allow same title to be registered twice", async function(){
        const [,b,c] = await ethers.getSigners();
        const registry = await ethers.deployContract("Register");

        await registry.register(TITLE,b.address,H);
        await expect(registry.register(TITLE,b.address,H2)).to.be.revertedWithCustomError(registry,"AlreadyRegistered");
     });

});