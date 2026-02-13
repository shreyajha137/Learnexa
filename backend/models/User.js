import mongoose from "mongoose"
import bcrypt from "bcryptjs"

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        reqired: [true,"please provide a username"],
        unique: true,
        trim: true,
        minlength: [3,"username must be atleast 3 characters long"]

    },
    email: {
        type: String,
        reqired: [true,"please provide a password"],
        unique: true,
        lowercase: true,
        match: ['/^@.+',"please provide a valid email"]   
    },
    password: {
        type: String,
        reqired: [true,"please provide a password"],
        minlength: [6,"password must be atleast 6 characters long"],
        select: false
    },
    profileImage: {
        type: String,
        default: null
    }
},{
    timestamps: true
});
UserSchema.pre('save', async function (next) {
    if(!this.isModified('password')){
        next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);   
})

UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
    
}

const User = mongoose.model('user', UserSchema);

export default User;