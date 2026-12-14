import {expect} from "chai";
import {network} from "hardhat";

const {ethers} = await network.create();

describe("SaleEscrow",function(){
    const title = "KJD/208/BLOCK-C";
    async function deployEscrowFixture(){
        const [officer,buyer,seller1,seller2,stranger] = await ethers.getSigners();

        const Register = await ethers.getContractFactory("Register");
        const register = await Register.deploy();

        const MockKES = await ethers.getContractFactory("MockKES");
        const token = await MockKES.deploy();

        const SaleEscrow = await ethers.getContractFactory("SaleEscrow");
        const escrow = await SaleEscrow.deploy(await token.getAddress(),await register.getAddress());

        return {escrow,token,register,officer,buyer,seller1,seller2,stranger};
    }

    it("set immutable token,register, and officer addresses on deploy",async function(){
        const {escrow,token,register,officer} = await deployEscrowFixture();

        expect(await escrow.tokenAddress()).to.equal(await token.getAddress());
        expect(await escrow.registerAddress()).to.equal(await register.getAddress());
        expect(await escrow.officer()).to.equal(officer.address);
    });

    it("allows officer to create a valid deal and getDeal returns the saved fields", async function(){
        const {escrow,buyer,seller1,seller2} = await deployEscrowFixture();
        const sellers = [seller1.address,seller2.address];
        const shares = [7000n,3000n];
        const price = ethers.parseEther("250000");

        const returnedId = await escrow.createDeal.staticCall(title,buyer.address,sellers,shares,price);

        expect(returnedId).to.equal(1n);

        // await escrow.createDeal(title,buyer.address,sellers,shares,price);

        await expect(escrow.createDeal(title,buyer.address,sellers,shares,price)).to.emit(escrow,"DealCreated").withArgs(1n,title,buyer.address,sellers,shares,price);

        const deal = await escrow.getDeal(1);

        expect(deal.titleNo).to.equal(title);
        expect(deal.buyer).to.equal(buyer.address);
        expect(deal.sellers).to.deep.equal(sellers);
        expect(deal.sharesBps).to.deep.equal(shares);
        expect(deal.status).to.equal(1n);
    });

    it("returns status.none(0) for an unused deal id",async function(){
        const {escrow} = await deployEscrowFixture();

        expect((await escrow.getDeal(999)).status).to.equal(0n);
    });

    it("reverts with officerAccessOnly when called by a non-officer",async function(){
        const {escrow,buyer,seller1,seller2,stranger} = await deployEscrowFixture();
        const sellers = [seller1.address,seller2.address];
        const shares = [7000n,3000n];

        await expect(escrow.connect(stranger).createDeal(title,buyer.address,sellers,shares,27884n)).to.be.revertedWithCustomError(escrow,"OfficerAccessOnly");
    });

});