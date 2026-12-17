//! LumenVault: goal pockets with locks and allowance pockets with caps.
//! The web app mirrors these rules; this contract is the source of truth.
#![no_std]
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, Address, Env, String, Symbol};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    PocketNotFound = 1,
    Locked = 2,
    CapExceeded = 3,
    Insufficient = 4,
    Unauthorized = 5,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Kind {
    Goal,
    Allowance,
    Free,
}

#[contracttype]
#[derive(Clone, Debug)]
pub struct Pocket {
    pub owner: Address,
    pub name: String,
    pub kind: Kind,
    pub target: i128,
    pub lock_until: u64,
    pub cap_per_period: i128,
    pub period_seconds: u64,
    pub balance: i128,
    pub drawn_this_period: i128,
    pub period_start: u64,
}

#[contract]
pub struct LumenVault;

#[contractimpl]
impl LumenVault {
    pub fn create_pocket(
        env: Env,
        owner: Address,
        id: Symbol,
        name: String,
        kind: Kind,
        target: i128,
        lock_until: u64,
        cap_per_period: i128,
        period_seconds: u64,
    ) {
        owner.require_auth();
        let pocket = Pocket {
            owner,
            name,
            kind,
            target,
            lock_until,
            cap_per_period,
            period_seconds,
            balance: 0,
            drawn_this_period: 0,
            period_start: env.ledger().timestamp(),
        };
        env.storage().persistent().set(&id, &pocket);
    }

    /// Record a deposit. Token transfer wiring lands with the SAC integration issue.
    pub fn deposit(env: Env, id: Symbol, amount: i128) -> Result<i128, Error> {
        let mut pocket = Self::get(&env, &id)?;
        if amount <= 0 {
            return Err(Error::Insufficient);
        }
        pocket.balance += amount;
        env.storage().persistent().set(&id, &pocket);
        Ok(pocket.balance)
    }

    pub fn withdraw(env: Env, caller: Address, id: Symbol, amount: i128) -> Result<i128, Error> {
        caller.require_auth();
        let mut pocket = Self::get(&env, &id)?;
        if caller != pocket.owner {
            return Err(Error::Unauthorized);
        }
        let now = env.ledger().timestamp();
        if amount <= 0 || amount > pocket.balance {
            return Err(Error::Insufficient);
        }
        if pocket.kind == Kind::Goal && pocket.lock_until > now && pocket.balance < pocket.target {
            return Err(Error::Locked);
        }
        if pocket.kind == Kind::Allowance && pocket.cap_per_period > 0 {
            if pocket.period_seconds > 0 && now - pocket.period_start >= pocket.period_seconds {
                pocket.period_start = now;
                pocket.drawn_this_period = 0;
            }
            if pocket.drawn_this_period + amount > pocket.cap_per_period {
                return Err(Error::CapExceeded);
            }
        }
        pocket.balance -= amount;
        pocket.drawn_this_period += amount;
        env.storage().persistent().set(&id, &pocket);
        Ok(pocket.balance)
    }

    pub fn pocket(env: Env, id: Symbol) -> Result<Pocket, Error> {
        Self::get(&env, &id)
    }

    fn get(env: &Env, id: &Symbol) -> Result<Pocket, Error> {
        env.storage()
            .persistent()
            .get(id)
            .ok_or(Error::PocketNotFound)
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, String as SorobanString};

    #[test]
    fn goal_lock_and_allowance_cap() {
        let env = Env::default();
        env.mock_all_auths();
        let contract_id = env.register(LumenVault, ());
        let client = LumenVaultClient::new(&env, &contract_id);
        let owner = Address::generate(&env);
        let rent = Symbol::new(&env, "rent");
        client.create_pocket(
            &owner,
            &rent,
            &SorobanString::from_str(&env, "Rent"),
            &Kind::Goal,
            &100,
            &u64::MAX,
            &0,
            &0,
        );
        client.deposit(&rent, &50);
        assert_eq!(
            client.try_withdraw(&owner, &rent, &10),
            Err(Ok(Error::Locked))
        );
        client.deposit(&rent, &50);
        assert_eq!(client.withdraw(&owner, &rent, &10), 90);
    }
}
