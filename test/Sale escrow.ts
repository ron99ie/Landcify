import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("SaleEscrow", function () {
  const title = "KJD/208/BLOCK-C";

  async function deployEscrowFixture() {
    const [officer, buyer, seller1, seller2, stranger] = await ethers.getSigners();

    const Register = await ethers.getContractFactory("Register");
    const register = await Register.deploy();

    const MockKES = await ethers.getContractFactory("MockKES");
    const token = await MockKES.deploy();

    const SaleEscrow = await ethers.getContractFactory("SaleEscrow");
    const escrow = await SaleEscrow.deploy(
      await token.getAddress(),
      await register.getAddress()
    );

    return { escrow, token, register, officer, buyer, seller1, seller2, stranger };
  }

  it("sets immutable token, register, and officer addresses on deploy", async function () {
    const { escrow, token, register, officer } = await deployEscrowFixture();

    expect(await escrow.tokenAddress()).to.equal(await token.getAddress());
    expect(await escrow.registerAddress()).to.equal(await register.getAddress());
    expect(await escrow.officer()).to.equal(officer.address);
  });

  it("allows officer to create a valid deal and getDeal returns the saved fields", async function () {
    const { escrow, buyer, seller1, seller2 } = await deployEscrowFixture();
    const sellers = [seller1.address, seller2.address];
    const shares = [7000n, 3000n];
    const price = ethers.parseEther("250000");

    const returnedId = await escrow.createDeal.staticCall(
      title,
      buyer.address,
      sellers,
      shares,
      price
    );

    expect(returnedId).to.equal(1n);

    await expect(escrow.createDeal(title, buyer.address, sellers, shares, price))
      .to.emit(escrow, "DealCreated")
      .withArgs(1n, title, buyer.address, sellers, shares, price);

    const deal = await escrow.getDeal(1);

    expect(deal.titleNo).to.equal(title);
    expect(deal.buyer).to.equal(buyer.address);
    expect(deal.sellers).to.deep.equal(sellers);
    expect(deal.sharesBps).to.deep.equal(shares);
    expect(deal.price).to.equal(price);
    expect(deal.status).to.equal(1n);
  });

  it("returns status.none (0) for an unused deal id", async function () {
    const { escrow } = await deployEscrowFixture();

    expect((await escrow.getDeal(999)).status).to.equal(0n);
  });

  it("reverts with OfficerAccessOnly when called by a non-officer", async function () {
    const { escrow, buyer, seller1, seller2, stranger } = await deployEscrowFixture();
    const sellers = [seller1.address, seller2.address];
    const shares = [7000n, 3000n];

    await expect(
      escrow.connect(stranger).createDeal(title, buyer.address, sellers, shares, 27884n)
    ).to.be.revertedWithCustomError(escrow, "OfficerAccessOnly");
  });

  it("reverts with LengthMismatch when sellers and sharesBps lengths differ", async function () {
    const { escrow, buyer, seller1, seller2 } = await deployEscrowFixture();

    await expect(
      escrow.createDeal(
        "NAIROBI/BLOCK1/123",
        buyer.address,
        [seller1.address, seller2.address],
        [10000n],
        1000n
      )
    ).to.be.revertedWithCustomError(escrow, "LengthMismatch");
  });

  it("reverts with EmptySeller when sellers array is empty", async function () {
    const { escrow, buyer } = await deployEscrowFixture();

    await expect(
      escrow.createDeal("NAIROBI/BLOCK1/123", buyer.address, [], [], 1000n)
    ).to.be.revertedWithCustomError(escrow, "EmptySeller");
  });

  it("reverts with InvalidShareSum when shares do not add up to 10000", async function () {
    const { escrow, buyer, seller1, seller2 } = await deployEscrowFixture();

    // Under 10000
    await expect(
      escrow.createDeal(
        "NAIROBI/BLOCK1/123",
        buyer.address,
        [seller1.address, seller2.address],
        [5000n, 4000n],
        1000n
      )
    ).to.be.revertedWithCustomError(escrow, "InvalidShareSum");

    // Over 10000
    await expect(
      escrow.createDeal(
        "NAIROBI/BLOCK1/123",
        buyer.address,
        [seller1.address, seller2.address],
        [6000n, 5000n],
        1000n
      )
    ).to.be.revertedWithCustomError(escrow, "InvalidShareSum");
  });

  it("reverts with ZeroPrice when price is 0", async function () {
    const { escrow, buyer, seller1 } = await deployEscrowFixture();

    await expect(
      escrow.createDeal("NAIROBI/BLOCK1/123", buyer.address, [seller1.address], [10000n], 0n)
    ).to.be.revertedWithCustomError(escrow, "ZeroPrice");
  });

  it("reverts with EmptyBuyer when buyer is the zero address", async function () {
    const { escrow, seller1 } = await deployEscrowFixture();

    await expect(
      escrow.createDeal(
        "NAIROBI/BLOCK1/123",
        ethers.ZeroAddress,
        [seller1.address],
        [10000n],
        1000n
      )
    ).to.be.revertedWithCustomError(escrow, "EmptyBuyer");
  });

  it("reverts with EmptyTitle when titleNo is an empty string", async function () {
    const { escrow, buyer, seller1 } = await deployEscrowFixture();

    await expect(
      escrow.createDeal("", buyer.address, [seller1.address], [10000n], 1000n)
    ).to.be.revertedWithCustomError(escrow, "EmptyTitle");
  });

  describe("fund (Task A6)", function () {
    async function createdDealFixture() {
      const base = await deployEscrowFixture();
      const { escrow, token, buyer, seller1, seller2 } = base;
      const sellers = [seller1.address, seller2.address];
      const shares = [7000n, 3000n];
      const price = ethers.parseEther("250000");

      await token.mint(buyer.address, price * 2n);
      await escrow.createDeal(title, buyer.address, sellers, shares, price);

      return { ...base, dealId: 1n, sellers, shares, price };
    }

    it("reverts when buyer has not approved the escrow contract", async function () {
      const { escrow, token, buyer, dealId } = await createdDealFixture();

      await expect(
        escrow.connect(buyer).fund(dealId)
      ).to.be.revertedWithCustomError(token, "ERC20InsufficientAllowance");
    });

    it("reverts with BuyerAccessOnly when called by a non-buyer", async function () {
      const { escrow, stranger, dealId } = await createdDealFixture();

      await expect(
        escrow.connect(stranger).fund(dealId)
      ).to.be.revertedWithCustomError(escrow, "BuyerAccessOnly");
    });

    it("reverts with DealDoesntExist when deal ID does not exist", async function () {
      const { escrow, buyer } = await createdDealFixture();

      await expect(
        escrow.connect(buyer).fund(999n)
      ).to.be.revertedWithCustomError(escrow, "DealDoesntExist");
    });

    it("reverts with AlreadyFunded when trying to fund the same deal twice", async function () {
      const { escrow, token, buyer, dealId, price } = await createdDealFixture();
      const escrowAddress = await escrow.getAddress();

      await token.connect(buyer).approve(escrowAddress, price);
      await escrow.connect(buyer).fund(dealId);

      // Approve again and attempt a second funding
      await token.connect(buyer).approve(escrowAddress, price);
      await expect(
        escrow.connect(buyer).fund(dealId)
      ).to.be.revertedWithCustomError(escrow, "AlreadyFunded");
    });

    it("pulls full price into escrow, sets status to funded (2), and emits Funded", async function () {
      const { escrow, token, buyer, dealId, price } = await createdDealFixture();
      const escrowAddress = await escrow.getAddress();

      await token.connect(buyer).approve(escrowAddress, price);

      await expect(escrow.connect(buyer).fund(dealId))
        .to.emit(escrow, "Funded")
        .withArgs(dealId, buyer.address, price);

      expect(await token.balanceOf(escrowAddress)).to.equal(price);

      const deal = await escrow.getDeal(dealId);
      expect(deal.status).to.equal(2n);
    });
  });
});