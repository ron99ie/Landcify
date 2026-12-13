import {expect} from "chai";
import {network} from "hardhat";

const {ethers} = await network.create();

describe("MockKES", function(){
    let token: any;
    let owner: any, alice: any, bob: any;

    beforeEach(async function(){
       [owner,alice,bob] = await ethers.getSigners();
       token = await ethers.deployContract("MockKES");
    });

    it("allows owner to mint tokens", async function(){
        const amount = ethers.parseEther("1000");

        await token.mint(alice.address, amount);

        expect(await token.balanceOf(alice.address)).to.equal(amount);
    });

    it("allows transferring tokens between accounts",async function(){
        const amount = ethers.parseEther("1000");
        const send = ethers.parseEther("500");

        await token.mint(alice.address,amount);

        await token.connect(alice).transfer(bob.address,send);

        expect(await token.balanceOf(alice.address)).to.equal(send);
        expect(await token.balanceOf(bob.address)).to.equal(send);
    });

    it("allows approve and transferFrom",async function(){
        const amount = ethers.parseEther("1000");
        const allowance = ethers.parseEther("500");
        await token.mint(alice.address,amount);
        await token.connect(alice).approve(bob.address,allowance);
        await token.connect(bob).transferFrom(alice.address,bob.address,allowance);

        expect(await token.balanceOf(alice.address)).to.equal(allowance);
        expect(await token.balanceOf(bob.address)).to.equal(allowance);
    });

    it("reverts when a non-owner tries to mint",async function(){
        const amount = ethers.parseEther("1000");

        await expect(token.connect(alice).mint(bob.address,amount)).to.be.revertedWithCustomError(token,"OwnableUnauthorizedAccount").withArgs(alice.address);
    });

});